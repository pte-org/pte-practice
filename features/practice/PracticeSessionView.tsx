"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { ConfirmDialog, useToast } from "@/common/components";
import { useOnlineStatus } from "@/common/hooks/useOnlineStatus";
import { useTranslation } from "@/common/i18n";
import { ChatLayout } from "@/features/chat/ChatLayout";
import { wordCountIssue } from "./answer-checks";
import { countPracticeWords } from "./media/text-utils";
import { sessionDisplayName } from "./presentation";
import { useLeaveGuard } from "./session/useLeaveGuard";
import { createPracticeApiClient, errorText, PracticeApiError } from "./api";
import { MOCK_TEST_KIND, PRACTICE_ROUTES } from "./constants";
import { reviewHref, sessionOrigin } from "./review-return";
import type { PracticeItemResult, PracticeSession } from "./contracts";
import { uploadPracticeRecording } from "./media/api";
import { createRecordingCommitter, hasLocalRecording } from "./media/recordingDrafts";
import { createRecordingDraftSaver } from "./session/recordingCommit";
import { INITIAL_PRACTICE_SESSION_STATE, practiceSessionReducer } from "./session-state";
import { fixtureFromPracticeTask } from "./task-content";
import { effectiveDraft, hasAnswer, parsePayload, sessionErrorMessage } from "./session/session-draft";
import { footerButtons } from "./session/footer-buttons";
import { pendingResult, type HistoryItem } from "./session/session-history";
import { checksOnSelect, hasVerdicts, showsAnswerCheck } from "./session/instant-feedback";
import { SessionErrorCard, SessionLoading } from "./session/SessionStateCards";
import { FinishSessionButton } from "./session/FinishSessionButton";
import { SessionTaskView, type MissingField } from "./session/SessionTaskView";
import { useHeartbeat } from "./session/useHeartbeat";
import { useHistoryHydration } from "./session/useHistoryHydration";
import { useSessionDraft } from "./session/useSessionDraft";
import { useSessionLifecycle } from "./session/useSessionLifecycle";
import { useSessionMutations } from "./session/useSessionMutations";

export function PracticeSessionView() {
  const router = useRouter();
  const { t } = useTranslation();
  const api = useMemo(() => createPracticeApiClient(), []);
  const [state, dispatch] = useReducer(practiceSessionReducer, INITIAL_PRACTICE_SESSION_STATE);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [viewingHistoryIndex, setViewingHistoryIndex] = useState<number | null>(null);
  const [missing, setMissing] = useState<MissingField>(null);
  const sessionRef = useRef<PracticeSession | null>(null);
  const questionStartTime = useRef<number>(0);
  const { draft, draftTaskId, setDraft, setDraftTaskId, hydrateDraft, editAnswer, readDraft, forgetDraft,
    recordingDrafts, hasRecordingDrafts, restoreRecordings } = useSessionDraft();
  const [commitRecording] = useState(createRecordingCommitter);
  const [saveRecordingDrafts] = useState(createRecordingDraftSaver);
  const { showToast } = useToast();
  const online = useOnlineStatus();
  const [recorderBusy, setRecorderBusy] = useState(false);
  const [confirm, setConfirm] = useState<null | "pause" | "finish" | "finishEmpty" | { words: number; min: number | null; max: number | null }>(null);
  useLeaveGuard(recorderBusy || hasRecordingDrafts, () => showToast(t("session.exitBeforeLeaving"), { tone: "warning" }));
  const wasOnline = useRef(online);
  useEffect(() => {
    if (wasOnline.current === online) return;
    wasOnline.current = online;
    showToast(online ? t("session.online") : t("session.offline"), { tone: online ? "success" : "warning" });
  }, [online, showToast, t]);

  const errorMessage = useCallback((reason: unknown) => sessionErrorMessage(reason, {
    conflict: t("ui.sessionConflict"), expired: t("ui.sessionExpired"), fallback: t("ui.sessionError"),
    describe: (reason) => errorText(reason, t),
  }), [t]);
  const heartbeat = useHeartbeat({ api, phase: state.phase, sessionRef, dispatch, errorMessage });
  const { runMutation, retryLastMutation, hasRetryAction } = useSessionMutations({
    api, dispatch, sessionRef, heartbeat, hydrateDraft, errorMessage, unavailableMessage: t("ui.sessionError"),
    onConflict: () => showToast(t("session.conflict"), { tone: "warning" }),
  });
  const hydratedSessionId = useRef<string | null>(null);
  const resetScreen = useCallback(() => {
    // This view stays mounted across tasks; the previous task's warning must not leak into the next session.
    setHistory([]);
    setViewingHistoryIndex(null);
    setMissing(null);
    hydratedSessionId.current = null;
  }, []);
  const { reload } = useSessionLifecycle({
    api, dispatch, hydrateDraft, onReset: resetScreen, errorMessage,
    accessLockedMessage: t("ui.accessLocked"), unsupportedMessage: t("ui.sessionUnsupported"),
  });

  useEffect(() => {
    sessionRef.current = state.session;
  }, [state.session]);

  useHistoryHydration(api, state.session, hydratedSessionId, setHistory);

  // Recordings made before the tab was closed or reloaded come back from this device; the current one is shown.
  const restoredFor = useRef<string | null>(null);
  const loadedSessionId = state.session?.publicId;
  useEffect(() => {
    if (!loadedSessionId || restoredFor.current === loadedSessionId) return;
    restoredFor.current = loadedSessionId;
    void restoreRecordings(loadedSessionId).then((itemIds) => {
      const current = sessionRef.current?.currentTask;
      if (!current || !itemIds.includes(current.publicId)) return;
      const kept = readDraft(loadedSessionId, current.publicId);
      if (!kept) return;
      setDraftTaskId(current.publicId);
      setDraft(kept.payload);
    });
  }, [loadedSessionId, readDraft, restoreRecordings, setDraft, setDraftTaskId]);

  const currentTaskId = state.session?.currentTask?.publicId;
  useEffect(() => {
    questionStartTime.current = Date.now();
  }, [currentTaskId]);

  const sessionTask = state.session?.currentTask;
  const fixture = useMemo(() => sessionTask ? fixtureFromPracticeTask(sessionTask) : null, [sessionTask]);
  const activeTask = viewingHistoryIndex !== null
    ? history[viewingHistoryIndex]?.task ?? sessionTask
    : sessionTask;
  const activeFixture = viewingHistoryIndex !== null
    ? history[viewingHistoryIndex]?.fixture ?? fixture
    : fixture;

  useEffect(() => {
    const session = state.session;
    if (!session || !activeTask) return;
    const local = readDraft(session.publicId, activeTask.publicId);
    if (local) {
      setDraftTaskId(activeTask.publicId);
      setDraft(local.payload);
    } else {
      setDraftTaskId(activeTask.publicId);
      setDraft(parsePayload(activeTask.savedPayload));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-hydrate when switching to a different task or session
  }, [state.session?.publicId, activeTask?.publicId, setDraft, setDraftTaskId, readDraft]);

  const goHome = () => {
    if (hasRecordingDrafts || recorderBusy) {
      showToast(t("session.exitBeforeLeaving"), { tone: "warning" });
      return;
    }
    router.push(PRACTICE_ROUTES.home);
  };
  // Leaves without saving the answer in progress: unsaved recordings are dropped, earlier saved answers stay. A
  // session with nothing saved is dropped on the server too, so Home does not list it as in progress.
  const exitWithoutSaving = async () => {
    const session = sessionRef.current ?? state.session;
    if (session) for (const entry of recordingDrafts(session.publicId)) forgetDraft(session.publicId, entry.itemId);
    closeConfirm();
    // A failed discard only leaves the empty session listed; leaving must still work.
    if (session) await api.discardSession(session.publicId).catch(() => false);
    router.replace(PRACTICE_ROUTES.home);
  };
  const unavailable = () => Promise.reject(new PracticeApiError(t("ui.sessionError"), 0, "SESSION_UNAVAILABLE"));

  const begin = () => runMutation("begin", (key) => sessionRef.current
    ? api.beginSession(sessionRef.current.publicId, sessionRef.current.version, key) : unavailable());

  const overviewSessionId = state.phase === "overview" ? state.session?.publicId : undefined;
  const beganFor = useRef<string | null>(null);
  useEffect(() => {
    if (!overviewSessionId || beganFor.current === overviewSessionId) return;
    beganFor.current = overviewSessionId;
    void begin();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- begin only reads refs and stable callbacks; it runs once per session
  }, [overviewSessionId]);

  const saveAndExit = () => {
    const session = sessionRef.current ?? state.session;
    if (!session) return Promise.resolve();
    const task = activeTask;
    const savedDraft = task ? effectiveDraft(task, draftTaskId, draft) : {};
    return runMutation(`exit:${task?.publicId ?? "overview"}`, async (key) => {
      // Drafts from other visited items stay local until this explicit exit as well.
      await saveRecordingDrafts(api, recordingDrafts(session.publicId), task?.publicId, sessionRef, key, forgetDraft);
      const payload = task ? await commitRecording(savedDraft, (blob, duration) =>
        uploadPracticeRecording(api, blob, session.publicId, task.publicId, duration)) : {};
      const draftRequest = task && hasAnswer(payload) ? {
        itemPublicId: task.publicId, payload: JSON.stringify(payload), confidence: null,
      } : undefined;
      return sessionRef.current
        ? api.saveAndExit(sessionRef.current.publicId, sessionRef.current.version, draftRequest, key) : unavailable();
    },
    (next) => {
      for (const entry of recordingDrafts(session.publicId)) forgetDraft(session.publicId, entry.itemId);
      dispatch({ type: "exited", session: next });
      router.replace(PRACTICE_ROUTES.home);
    });
  };

  const skip = () => {
    const session = state.session;
    const task = session?.currentTask;
    if (!session || !task) return Promise.resolve();
    const start = questionStartTime.current || Date.now();
    const timeSpent = Math.max(1, Math.round((Date.now() - start) / 1000));
    return runMutation(`skip:${task.publicId}`, (key) => sessionRef.current
      ? api.skip(sessionRef.current.publicId, task.publicId, sessionRef.current.version, key) : unavailable(),
    (next) => {
      forgetDraft(session.publicId, task.publicId);
      setHistory((prev) => [
        ...prev,
        {
          task,
          fixture,
          answer: {},
          result: null,
          timeSpentSeconds: timeSpent,
          isSkipped: true,
        },
      ]);
      setDraft({});
      setDraftTaskId(next.currentTask?.publicId ?? null);
      dispatch({ type: "mutation_succeeded", session: next });
    });
  };

  /** Submits; a written answer outside its word range is confirmed first unless `confirmed`. */
  const submit = (confirmed = false, picked?: Record<string, unknown>) => {
    const session = state.session;
    const task = activeTask;
    if (!session || !task) return Promise.resolve();
    let answerDraft = picked ?? effectiveDraft(task, draftTaskId, draft);
    // Missing input is a warning on the form, not a failed session: the student keeps their draft and fixes it in place.
    if (!hasAnswer(answerDraft)) { setMissing("answer"); return Promise.resolve(); }
    setMissing(null);
    const content = task.content;
    if (!confirmed && typeof answerDraft.text === "string" && content) {
      const words = countPracticeWords(answerDraft.text);
      if (wordCountIssue(words, content.minWordCount, content.maxWordCount)) {
        setConfirm({ words, min: content.minWordCount, max: content.maxWordCount });
        return Promise.resolve();
      }
    }
    const start = questionStartTime.current || Date.now();
    const timeSpent = Math.max(1, Math.round((Date.now() - start) / 1000));
    return runMutation(`answer:${task.publicId}`, async (key) => {
      await saveRecordingDrafts(api, recordingDrafts(session.publicId), task.publicId, sessionRef, key, forgetDraft);
      answerDraft = await commitRecording(answerDraft, (blob, duration) =>
        uploadPracticeRecording(api, blob, session.publicId, task.publicId, duration));
      return sessionRef.current ? api.answer(sessionRef.current.publicId, task.publicId, {
        clientVersion: sessionRef.current.version, payload: JSON.stringify(answerDraft), confidence: null,
      }, key) : unavailable();
    },
    (next) => {
      forgetDraft(session.publicId, task.publicId);
      const newResult: PracticeItemResult = next.itemResult
        // No result back means the answer is only saved: it waits for "Chấm điểm", it did not score 0.
        ?? { ...pendingResult(task.publicId, task.taskCode), state: "NONE" };
      const answered = { answer: answerDraft, result: newResult, isSkipped: false, timeSpentSeconds: timeSpent };
      if (viewingHistoryIndex !== null) {
        setHistory((prev) => prev.map((item, idx) => idx === viewingHistoryIndex ? { ...item, ...answered } : item));
      } else {
        // The answer is saved: move straight on, its result stays reachable with "Trước".
        setHistory((prev) => [...prev, { task, fixture: activeFixture, ...answered }]);
        // A choice answer comes back with its verdicts: stay on it so the student sees them before moving on.
        setViewingHistoryIndex(hasVerdicts(newResult) ? history.length : null);
        setDraft({});
        setDraftTaskId(next.currentTask?.publicId ?? null);
      }
      sessionRef.current = next;
      dispatch({ type: "mutation_succeeded", session: next });
    });
  };

  const skippedCount = history.filter((entry) => entry.isSkipped).length;

  const handleNext = () => {
    if (viewingHistoryIndex === null) { void skip(); return; }
    setViewingHistoryIndex(viewingHistoryIndex < history.length - 1 ? viewingHistoryIndex + 1 : null);
  };

  const handleSubmitAnswer = () => {
    // Sending the last question ends the session and locks the skipped ones, so that is confirmed first.
    if (buttons.finishes && skippedCount > 0) { setConfirm("finish"); return; }
    void submit();
  };

  /** Timed answering ended: send what is typed (skipping the word-range prompt), or skip an empty question. */
  const handleTimeUp = () => {
    if (state.phase === "submitting") return;
    const task = activeTask;
    if (!task) return;
    if (hasAnswer(effectiveDraft(task, draftTaskId, draft))) { void submit(true); return; }
    // A skipped question opened from history is not the live one, so only the live question can be skipped here.
    if (viewingHistoryIndex === null) void skip();
  };

  const handlePrev = () => {
    if (viewingHistoryIndex !== null) {
      if (viewingHistoryIndex > 0) {
        setViewingHistoryIndex(viewingHistoryIndex - 1);
      }
    } else if (history.length > 0) {
      setViewingHistoryIndex(history.length - 1);
    }
  };

  const refreshPrompt = async () => {
    const current = sessionRef.current ?? state.session;
    if (!current) return;
    const latest = await api.getSession(current.publicId);
    sessionRef.current = latest;
    dispatch({ type: "received", session: latest });
  };

  const retry = () => { if (!retryLastMutation()) reload(); };

  // A finished session has one result screen, whichever way it ended: the review with the summary on top.
  const finishedSessionId = state.phase === "completed" && viewingHistoryIndex === null ? state.session?.publicId : undefined;
  const finishedOrigin = state.session ? sessionOrigin(state.session) : undefined;
  useEffect(() => {
    if (finishedSessionId) router.replace(reviewHref(finishedSessionId, finishedOrigin));
  }, [finishedSessionId, finishedOrigin, router]);

  const session = state.session;
  if (state.phase === "loading") return <SessionLoading />;
  if (state.phase === "error") {
    return <SessionErrorCard message={state.error} hasRetryAction={hasRetryAction} onRetry={retry} onBackHome={goHome} />;
  }
  // Pausing goes straight back home (see saveAndExit); the session stays resumable from Home and Progress.
  if (state.phase === "exited") return <SessionLoading />;
  if (!session) return null;

  // A new session starts straight away: the mode was chosen before it was created, so there is no overview step.
  if (state.phase === "overview") return <SessionLoading />;
  if (state.phase === "completed" && viewingHistoryIndex === null) return <SessionLoading />;
  const currentTask = activeTask;
  if (!currentTask) return <SessionLoading />;

  const activeHistoryItem = viewingHistoryIndex !== null ? history[viewingHistoryIndex] : null;
  const isItemScored = activeHistoryItem ? activeHistoryItem.result !== null : false;
  const isViewingOrSubmitted = isItemScored;
  const isScoring = activeHistoryItem?.result?.state === "SCORING";
  const currentDraft = effectiveDraft(currentTask, draftTaskId, draft);
  const activeValue = activeHistoryItem && isItemScored ? activeHistoryItem.answer : currentDraft;
  const isLastItem = viewingHistoryIndex === null && session.currentTask !== null
    && session.currentTask.orderIndex >= session.totalItemCount - 1;
  const buttons = footerButtons({
    viewingHistory: viewingHistoryIndex !== null, atFirstHistoryItem: viewingHistoryIndex === 0,
    historyLength: history.length, itemScored: isItemScored, isScoring,
    submitting: state.phase === "submitting", hasAnswer: hasAnswer(currentDraft),
    instantFeedback: showsAnswerCheck(session, currentTask), isLastItem,
  });

  const title = sessionDisplayName(session, (code) => (code === currentTask.taskCode ? currentTask.displayName : code), t);

  const closeConfirm = () => setConfirm(null);

  return (
    // A mock test is an exam rehearsal: the assistant would answer for the learner, so it is not offered there.
    <ChatLayout taskCode={currentTask.taskCode} exercisePrompt={activeFixture?.prompt}
      enabled={session.kind !== "MOCK_TEST"}>
      <SessionTaskView
        key={currentTask.publicId}
        session={session}
        task={currentTask}
        fixture={activeFixture}
        title={title}
        busy={state.phase === "submitting"}
        recorderBusy={recorderBusy}
        offline={!online}
        notice={state.error}
        missing={missing}
        value={activeValue}
        isSubmitted={isViewingOrSubmitted}
        verdicts={activeHistoryItem?.result?.optionVerdicts}
        showPrev={buttons.showPrev}
        onPrev={handlePrev}
        prevDisabled={buttons.prevDisabled}
        showSkip={buttons.showSkip}
        skipLabel={buttons.skipFinishes ? t("session.finish") : undefined}
        // The last question left empty ends the session as well, so that is confirmed like any submit.
        onSkip={() => { if (buttons.skipFinishes) setConfirm("finishEmpty"); else void skip(); }}
        showSubmit={buttons.showSubmit}
        submitDisabled={state.phase === "submitting"}
        submitLabel={buttons.finishes ? t("session.finish")
          : buttons.submitAdvances ? t(buttons.checksFirst ? "session.check" : "session.next") : t("session.submitAnswer")}
        onSubmitAnswer={handleSubmitAnswer}
        onTimeUp={handleTimeUp}
        readOnly={session.status === "COMPLETED" && viewingHistoryIndex !== null && !isItemScored}
        showNext={buttons.showNext}
        nextLabel={session.status === "COMPLETED" ? t("score.continue") : t("session.next")}
        onChange={(value) => {
          if (!isViewingOrSubmitted) {
            setMissing(null);
            editAnswer(session.publicId, currentTask.publicId, value);
            // Upload as soon as recording stops; "Tiếp theo" then reuses this upload instead of waiting for it.
            if (hasLocalRecording(value)) void commitRecording(value, (blob, duration) =>
              uploadPracticeRecording(api, blob, session.publicId, currentTask.publicId, duration)).catch(() => undefined);
            // One click settles a single-choice answer, so it is sent at once and its verdicts show straight away.
            if (checksOnSelect(session, currentTask)) void submit(false, value);
          }
        }}
        onLoadPlayback={() => api.getRecordingPlayback(session.publicId, currentTask.publicId).then((playback) => playback.url)}
        onActivityChange={setRecorderBusy}
        onRefreshPrompt={refreshPrompt}
        onSubmit={handleNext}
        onPause={() => {
          // Nothing done yet means nothing to save: leave at once (the server drops the empty session), no dialog.
          const untouched = session.answeredItemCount === 0 && !hasRecordingDrafts
            && !hasAnswer(effectiveDraft(currentTask, draftTaskId, draft));
          if (untouched) void exitWithoutSaving(); else setConfirm("pause");
        }}
        finishAction={isLastItem || (session.kind === MOCK_TEST_KIND && session.timingMode === "TIMED") ? undefined : <FinishSessionButton api={api} sessionId={session.publicId} reviewFrom={sessionOrigin(session)} mockTest={session.kind === MOCK_TEST_KIND}
          answeredCount={session.answeredItemCount} totalCount={session.totalItemCount} disabled={state.phase === "submitting" || recorderBusy || !online} />}
      />
      <ConfirmDialog open={confirm === "pause"} tone="accent" title={t("session.pauseTitle")} description={t("session.pauseDescription")}
        confirmLabel={t("session.pauseConfirm")} cancelLabel={t("session.exitWithoutSaving")} closeLabel={t("session.cancel")}
        onClose={closeConfirm} onCancel={() => void exitWithoutSaving()} onConfirm={() => { closeConfirm(); void saveAndExit(); }} />
      <ConfirmDialog open={confirm === "finish" || confirm === "finishEmpty"} tone="warning" title={t("session.finishTitle")}
        description={t("session.finishSkipped").replace("{n}", String(skippedCount + (confirm === "finishEmpty" ? 1 : 0)))}
        confirmLabel={t("session.finish")} cancelLabel={t("session.finishBack")}
        onClose={closeConfirm} onConfirm={() => { const empty = confirm === "finishEmpty"; closeConfirm(); void (empty ? skip() : submit()); }} />
      {confirm !== null && typeof confirm === "object" ? (
        <ConfirmDialog open tone="warning" title={t("session.wordsTitle").replace("{n}", String(confirm.words))}
          description={t("session.wordsDescription").replace("{min}", String(confirm.min ?? 0))
            .replace("{max}", String(confirm.max ?? "∞")).replace("{n}", String(confirm.words))}
          confirmLabel={t("session.submitAnyway")} cancelLabel={t("session.cancel")}
          onClose={closeConfirm} onConfirm={() => { closeConfirm(); void submit(true); }} />
      ) : null}
    </ChatLayout>
  );
}
