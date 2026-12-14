"use client";

import { ErrorPage } from "@/common/components";
import { useTranslation } from "@/common/i18n";
import { SessionSkeleton } from "./SessionSkeleton";

export function SessionLoading() {
  return <SessionSkeleton />;
}

interface SessionErrorCardProps {
  message: string | null;
  /** True when the failure came from a command that can be re-run, so the button says "retry that command". */
  hasRetryAction: boolean;
  onRetry: () => void;
  onBackHome: () => void;
}

export function SessionErrorCard({ message, hasRetryAction, onRetry, onBackHome }: SessionErrorCardProps) {
  const { t } = useTranslation();
  return (
    <ErrorPage testId="practice-session-error" description={message ?? t("ui.sessionError")} onRetry={onRetry}
      retryLabel={hasRetryAction ? t("ui.sessionRetryAction") : undefined} onHome={onBackHome} />
  );
}
