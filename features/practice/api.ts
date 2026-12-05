import type { TranslationKey } from "@/common/i18n";
import { API_ERROR_TEXT, API_PATHS, DEFAULT_API_BASE_URL, INVALID_LOGIN_ERROR_CODE, NETWORK_ERROR_CODE } from "./constants";
import type {
  PracticeCatalog,
  PracticeEntitlement,
  PracticeItemResult,
  PracticeReview,
  PracticeProgress,
  PracticeRecordingPlayback,
  StartSessionRequest,
  PracticeSession,
  PracticeSessionTokens,
} from "./contracts";
import { normalizeMockTests, type MockTest } from "../mockTests/mock-test-contracts";
import { normalizeReview } from "./review-contracts";
import type { PracticeAudioUploadGrant } from "./media/contracts";
import {
  normalizeCatalogResponse,
  normalizeEntitlementResponse,
  normalizePracticeItemResult,
  normalizePracticeProgressResponse,
  normalizePracticeSessionResponse,
  normalizeRecordingPlayback,
} from "./contracts";
import { clearPracticeSession, getPracticeSession, savePracticeSession } from "./session-storage";
import { refreshOnce } from "./token-refresh";
import { scoringRequests, withFeedbackLanguage } from "./scoring-api";
import type { Locale } from "@/common/i18n/types";
import type { ChangePasswordBody } from "../auth/change-password-body";

/** An error worded by this client rather than the server; `message` keeps the English wording for logs. */
export function clientApiError(key: TranslationKey, message: string, status: number, code: string | null): PracticeApiError {
  return new PracticeApiError(message, status, code, undefined, key);
}

/** The text to show for a failure: this client's own wording in the student's language, the server's as it came. */
export function errorText(error: unknown, t: (key: TranslationKey) => string): string | null {
  if (error instanceof PracticeApiError && error.messageKey) return t(error.messageKey);
  return error instanceof Error && error.message ? error.message : null;
}

export class PracticeApiError extends Error {
  constructor(
    message: string,
    public readonly status = 0,
    public readonly code: string | null = null,
    /** Structured detail of the error body, e.g. the reset time of an exhausted chat quota. */
    public readonly data?: unknown,
    /** Set when this client worded the error itself: the UI shows the translation in the student's language. */
    public readonly messageKey: TranslationKey | null = null,
  ) {
    super(message);
    this.name = "PracticeApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  allowRefresh?: boolean;
  authenticated?: boolean;
}

const request = practiceRequest;

export function createPracticeApiClient() {
  return {
    // The roster account an organization issued; no session exists yet, so a 401 is a bad password, not a stale token.
    login: (body: { username: string; password: string }) =>
      request<PracticeSessionTokens>(API_PATHS.login, {
        method: "POST",
        body,
        allowRefresh: false,
        authenticated: false,
      }),
    /** Always resolves: the server answers the same whether or not the account exists. */
    requestPasswordReset: (body: { email: string; username: string }): Promise<void> =>
      request<void>(API_PATHS.passwordResetRequest, { method: "POST", body, authenticated: false, allowRefresh: false })
        .then(() => undefined),
    /** Whether a reset link can still be used, asked before anything is typed. */
    isResetTokenUsable: async (token: string): Promise<boolean> => {
      const response = await request<unknown>(API_PATHS.passwordResetValidate,
        { method: "POST", body: { token }, authenticated: false, allowRefresh: false });
      return asRecord(response).valid === true;
    },
    confirmPasswordReset: (token: string, newPassword: string): Promise<void> =>
      request<void>(API_PATHS.passwordResetConfirm,
        { method: "POST", body: { token, newPassword }, authenticated: false, allowRefresh: false })
        .then(() => undefined),
    // A 401 here means the current password was wrong. Refreshing first would rotate the token the body carries,
    // and the server would then sign this very session out as "every other session".
    changePassword: (body: ChangePasswordBody): Promise<void> =>
      request<void>(API_PATHS.changePassword, { method: "POST", body, allowRefresh: false }).then(() => undefined),
    getEntitlement: async (): Promise<PracticeEntitlement> => {
      const response = await request<unknown>(API_PATHS.entitlement);
      return normalizeEntitlementResponse(response);
    },
    getCatalog: async (): Promise<PracticeCatalog> => {
      const response = await request<unknown>(API_PATHS.catalog);
      const catalog = normalizeCatalogResponse(response);
      if (!catalog) throw clientApiError("apiError.invalidCatalog", API_ERROR_TEXT.invalidCatalog, 502, "INVALID_CATALOG");
      return catalog;
    },
    listMockTests: async (): Promise<MockTest[]> => normalizeMockTests(await request<unknown>(API_PATHS.mockTests)),
    getProgress: async (): Promise<PracticeProgress> => {
      const response = await request<unknown>(API_PATHS.progress);
      return normalizePracticeProgressResponse(response);
    },
    startSession: async (body: StartSessionRequest, idempotencyKey = createPracticeIdempotencyKey("start")): Promise<PracticeSession> =>
      sessionMutation(API_PATHS.practiceSessions, "POST", body, idempotencyKey),
    getSession: async (publicId: string): Promise<PracticeSession> => {
      const response = await request<unknown>(`${API_PATHS.practiceSessions}/${publicId}`);
      return requireSession(response);
    },
    beginSession: async (publicId: string, clientVersion: number,
      idempotencyKey = createPracticeIdempotencyKey("begin")): Promise<PracticeSession> =>
      sessionMutation(`${API_PATHS.practiceSessions}/${publicId}/begin`, "POST", { clientVersion }, idempotencyKey),
    heartbeat: async (publicId: string, clientVersion: number,
      idempotencyKey = createPracticeIdempotencyKey("heartbeat")): Promise<PracticeSession> =>
      sessionMutation(`${API_PATHS.practiceSessions}/${publicId}/heartbeat`, "POST", { clientVersion }, idempotencyKey),
    answer: async (publicId: string, itemPublicId: string, body: {
      clientVersion: number;
      payload: string;
      /** Practice no longer asks for confidence; always null. */
      confidence: null;
    }, idempotencyKey = createPracticeIdempotencyKey("answer")): Promise<PracticeSession> =>
      sessionMutation(`${API_PATHS.practiceSessions}/${publicId}/items/${itemPublicId}/answer`, "POST", body, idempotencyKey),
    /** Saves the current item without leaving the session (a finished or re-done recording). */
    saveDraft: async (publicId: string, itemPublicId: string, body: {
      clientVersion: number;
      payload: string;
      confidence: "LOW" | "MEDIUM" | "HIGH" | null;
    }, idempotencyKey = createPracticeIdempotencyKey("draft")): Promise<PracticeSession> =>
      sessionMutation(`${API_PATHS.practiceSessions}/${publicId}/items/${itemPublicId}/draft`, "POST", body, idempotencyKey),
    /** Short-lived link to the student's own saved recording, for replay and waveform after a reload. */
    getRecordingPlayback: async (publicId: string, itemPublicId: string): Promise<PracticeRecordingPlayback> => {
      const response = await request<unknown>(`${API_PATHS.practiceSessions}/${publicId}/items/${itemPublicId}/recording`);
      const playback = normalizeRecordingPlayback(response);
      if (!playback) throw clientApiError("apiError.invalidSession", API_ERROR_TEXT.invalidSession, 502, "INVALID_PLAYBACK");
      return playback;
    },
    skip: async (publicId: string, itemPublicId: string, clientVersion: number,
      idempotencyKey = createPracticeIdempotencyKey("skip")): Promise<PracticeSession> =>
      sessionMutation(`${API_PATHS.practiceSessions}/${publicId}/items/${itemPublicId}/skip`, "POST", { clientVersion }, idempotencyKey),
    saveAndExit: async (publicId: string, clientVersion: number, draft?: {
      itemPublicId: string;
      payload: string;
      confidence: "LOW" | "MEDIUM" | "HIGH" | null;
      },
      idempotencyKey = createPracticeIdempotencyKey("exit")): Promise<PracticeSession> =>
      sessionMutation(`${API_PATHS.practiceSessions}/${publicId}/save-and-exit`, "POST", {
        clientVersion,
        ...(draft ?? {}),
      }, idempotencyKey),
    getItemResult: async (sessionPublicId: string, itemPublicId: string): Promise<PracticeItemResult> =>
      requireItemResult(await request<unknown>(
        `${API_PATHS.practiceSessions}/${sessionPublicId}/items/${itemPublicId}/result`)),
    retryScoring: async (sessionPublicId: string, itemPublicId: string,
      idempotencyKey = createPracticeIdempotencyKey("retry-scoring"), language?: Locale): Promise<PracticeItemResult> =>
      requireItemResult(await request<unknown>(withFeedbackLanguage(
        `${API_PATHS.practiceSessions}/${sessionPublicId}/items/${itemPublicId}/scoring/retry`, language),
        { method: "POST", headers: { "Idempotency-Key": idempotencyKey } })),
    ...scoringRequests(request, (code) => clientApiError("apiError.invalidSession", API_ERROR_TEXT.invalidSession, 502, code)),
    getReview: async (sessionPublicId: string): Promise<PracticeReview> =>
      normalizeReview(await request<unknown>(`${API_PATHS.practiceSessions}/${sessionPublicId}/review`), sessionPublicId),
    requestResponseAudio: (body: {
      contentType: "audio/wav";
      assetKind: "STUDENT_RESPONSE_AUDIO";
      sizeBytes: number;
      practiceSessionId: string;
      practiceItemId: string;
      purpose: "PRACTICE_RESPONSE_AUDIO";
    }): Promise<PracticeAudioUploadGrant> => request<PracticeAudioUploadGrant>(API_PATHS.mediaObjects, {
      method: "POST",
      body,
    }),
    completeResponseAudio: (mediaPublicId: string, body: {
      publicId: string;
      assetId: string;
      secureUrl: string;
      resourceType: string;
      format?: string;
      bytes: number;
      durationSeconds: number;
      version: number;
      signature: string;
    }): Promise<void> => request<void>(`${API_PATHS.mediaObjects}/${mediaPublicId}/complete`, {
      method: "POST",
      body,
    }).then(() => undefined),
  };
}

export type PracticeApiClient = ReturnType<typeof createPracticeApiClient>;

async function sessionMutation<TBody>(path: string, method: "POST", body: TBody,
  idempotencyKey: string): Promise<PracticeSession> {
  const response = await request<unknown>(path, {
    method,
    body,
    headers: { "Idempotency-Key": idempotencyKey },
  });
  return requireSession(response);
}

function requireItemResult(value: unknown): PracticeItemResult {
  const result = normalizePracticeItemResult(value);
  if (!result) throw clientApiError("apiError.invalidSession", API_ERROR_TEXT.invalidSession, 502, "INVALID_ITEM_RESULT");
  return result;
}

function requireSession(value: unknown): PracticeSession {
  const session = normalizePracticeSessionResponse(value);
  if (!session) throw clientApiError("apiError.invalidSession", API_ERROR_TEXT.invalidSession, 502, "INVALID_SESSION");
  return session;
}

export function createPracticeIdempotencyKey(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function practiceRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { allowRefresh = true, authenticated = true, body, headers: customHeaders, ...requestInit } = options;
  const session = authenticated ? getPracticeSession() : null;
  const headers = new Headers(customHeaders);
  if (body !== undefined) headers.set("Content-Type", "application/json");
  if (session?.accessToken) headers.set("Authorization", `Bearer ${session.accessToken}`);

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...requestInit,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw clientApiError("commonApiError.network", API_ERROR_TEXT.network, 0, NETWORK_ERROR_CODE);
  }

  if (response.status === 401 && allowRefresh && session?.refreshToken) {
    // Another request may already have refreshed while this one was in flight: retry with the new token.
    if (getPracticeSession()?.accessToken !== session.accessToken) return request<T>(path, { ...options, allowRefresh: false });
    const refreshed = await refreshOnce(session.refreshToken, refreshSession);
    if (refreshed) return request<T>(path, { ...options, allowRefresh: false });
    if (getPracticeSession()?.refreshToken !== session.refreshToken) {
      throw clientApiError("commonApiError.requestFailed", API_ERROR_TEXT.requestFailed, 409, "SESSION_CHANGED");
    }
    clearPracticeSession();
  }

  const bodyValue = await parseJson(response);
  if (!response.ok) {
    const errorRecord = asRecord(bodyValue);
    // A refused password is not an expired session: signing the student out over a typo would lose their work.
    const refusedCredential = errorRecord.code === INVALID_LOGIN_ERROR_CODE;
    if (response.status === 401 && authenticated && session && !refusedCredential
        && getPracticeSession()?.refreshToken === session.refreshToken) clearPracticeSession();
    const serverWorded = typeof errorRecord.userMessage === "string";
    throw new PracticeApiError(
      serverWorded ? errorRecord.userMessage as string : API_ERROR_TEXT.requestFailed,
      response.status,
      typeof errorRecord.code === "string" ? errorRecord.code : null,
      errorRecord.data,
      serverWorded ? null : "commonApiError.requestFailed",
    );
  }

  return unwrap<T>(bodyValue);
}

async function refreshSession(refreshToken: string): Promise<boolean> {
  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${API_PATHS.refreshToken}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
  } catch {
    throw clientApiError("commonApiError.network", API_ERROR_TEXT.network, 0, NETWORK_ERROR_CODE);
  }
  // Only an explicit authentication refusal invalidates credentials. Outages remain retryable.
  if (response.status === 401 || response.status === 403) return false;
  if (!response.ok) throw clientApiError("commonApiError.requestFailed", API_ERROR_TEXT.requestFailed, response.status, null);
  const value = unwrap<PracticeSessionTokens>(await parseJson(response));
  if (!value.accessToken || !value.refreshToken) {
    throw clientApiError("commonApiError.requestFailed", API_ERROR_TEXT.requestFailed, 502, "INVALID_REFRESH_RESPONSE");
  }
  // A response that finishes after sign-out must not resurrect the old session.
  if (getPracticeSession()?.refreshToken !== refreshToken) return false;
  savePracticeSession(value);
  return true;
}

export function getApiBaseUrl(): string {
  return (process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL).replace(/\/$/, "");
}

async function parseJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

function unwrap<T>(value: unknown): T {
  if (isRecord(value) && typeof value.success === "boolean" && "data" in value) {
    if (!value.success) {
      throw clientApiError("commonApiError.requestRejected", API_ERROR_TEXT.requestRejected, 400, asString(value.code));
    }
    return value.data as T;
  }
  return value as T;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
