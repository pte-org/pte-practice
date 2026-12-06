import { Suspense } from "react";
import { TranslatedLoadingState } from "@/common/components";
import { PracticeReviewView } from "@/features/practice/PracticeReviewView";

// StudentShell renders this page only after client-side authentication; layout opt-outs are not inherited.
export const instant = false;

export default function PracticeReviewPage() {
  return <Suspense fallback={<TranslatedLoadingState messageKey="ui.reviewPageLoading" />}><PracticeReviewView /></Suspense>;
}
