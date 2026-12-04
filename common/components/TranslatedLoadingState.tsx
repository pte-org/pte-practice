"use client";

import type { ReactElement } from "react";
import { useTranslation, type TranslationKey } from "@/common/i18n";
import { LoadingState } from "./LoadingState";

/** LoadingState for server-rendered fallbacks (route loading, Suspense): the text follows the student's language. */
export function TranslatedLoadingState({ messageKey }: { messageKey: TranslationKey }): ReactElement {
  const { t } = useTranslation();
  return <LoadingState message={t(messageKey)} />;
}
