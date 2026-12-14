"use client";

import { useEffect, useRef } from "react";
import { useToast, type ToastTone } from "./Toast";

/**
 * Shows `message` as a toast each time `trigger` changes to a new truthy value, such as a failed request's error
 * key. A value already present when the component mounts is not shown again.
 */
export function useToastOnChange(trigger: unknown, message: string | null | undefined, tone: ToastTone): void {
  const { showToast } = useToast();
  const lastTrigger = useRef(trigger);

  useEffect(() => {
    if (Object.is(trigger, lastTrigger.current)) return;
    lastTrigger.current = trigger;
    if (trigger && message) showToast(message, { tone });
  }, [trigger, message, tone, showToast]);
}
