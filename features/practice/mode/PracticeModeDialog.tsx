"use client";

import { useState, type ReactNode } from "react";
import { Modal } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import type { PracticeTimingMode } from "../contracts";
import { preferenceKey, type ModeTarget } from "./mode-target";
import { readModePreference, type ModePreference } from "./mode-preference";
import { TimedArt, UntimedArt } from "./ModeArt";

interface PracticeModeDialogProps {
  /** The target mock test; the dialog is closed when null or not a mock. */
  target: ModeTarget | null;
  onClose: () => void;
  onStart: (target: ModeTarget, preference: ModePreference) => void;
}

/** Chooses timed or untimed practice for a mock test before a session is created. */
export function PracticeModeDialog({ target, onClose, onStart }: PracticeModeDialogProps) {
  if (!target || target.kind !== "mock") return null;
  return <ModeChoice key={preferenceKey(target)} target={target} onClose={onClose} onStart={onStart} />;
}

function ModeChoice({ target, onClose, onStart }: Omit<PracticeModeDialogProps, "target"> & { target: ModeTarget }) {
  const { t } = useTranslation();
  const initial = readModePreference(preferenceKey(target));
  // Always opens on "No timer"; the learner opts in to the clock each time.
  const [timingMode, setTimingMode] = useState<PracticeTimingMode>("UNTIMED");

  return (
    <Modal open onClose={onClose} title={t("mode.chooseTitle")} closeLabel={t("mode.close")} size="lg" className="mode-dialog"
      footer={(
        <button className="button button-primary mode-start" type="button"
          onClick={() => onStart(target, { timingMode, questionCount: initial.questionCount })}>{t("mode.start")}</button>
      )}>
      <p className="mode-test-name">{target.title}</p>
      <div className="mode-options" role="radiogroup" aria-label={t("mode.modeLabel")}>
        <ModeOption selected={timingMode === "TIMED"} disabled={!target.timedAvailable} art={<TimedArt />}
          title={t("mode.timedTitle")} description={target.timedAvailable ? t("mode.timedDescription") : t("mode.timedUnavailable")}
          onSelect={() => setTimingMode("TIMED")} />
        <ModeOption selected={timingMode === "UNTIMED"} art={<UntimedArt />} title={t("mode.untimedTitle")}
          description={t("mode.untimedDescription")} onSelect={() => setTimingMode("UNTIMED")} />
      </div>
    </Modal>
  );
}

interface ModeOptionProps {
  selected: boolean;
  disabled?: boolean;
  art: ReactNode;
  title: string;
  description: string;
  onSelect: () => void;
}

function ModeOption({ selected, disabled = false, art, title, description, onSelect }: ModeOptionProps) {
  return (
    <button type="button" role="radio" aria-checked={selected} aria-disabled={disabled} disabled={disabled}
      className={`mode-option${selected ? " mode-option-selected" : ""}`} onClick={onSelect}>
      <span className="mode-option-art" aria-hidden="true">{art}</span>
      <span className="mode-option-pill">
        {selected ? <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
          <circle cx="10" cy="10" r="10" fill="currentColor" />
          <path d="M5.5 10.4l3 3 6-6.4" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg> : null}
        {title}
      </span>
      <span className="mode-option-description">{description}</span>
    </button>
  );
}
