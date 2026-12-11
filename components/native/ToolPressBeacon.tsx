"use client";

import { useEffect } from "react";
import { track } from "@/lib/shipsite-events";

/**
 * Site-owned press beacon. The measurement kit only reports a change of
 * data-state, so a press that stays idle, a sample, a clear, or a retry that
 * stays in error never becomes a task event. Every press inside the tool is
 * recorded here, retries included. Each press gets its own attempt id so the
 * kit's one-second dedupe cannot drop a second press of the same control.
 */
export default function ToolPressBeacon(): null {
  useEffect(() => {
    let presses = 0;
    const onPress = (event: Event) => {
      const target = event.target as Element | null;
      const control = target?.closest?.("button, a, [role='button'], input[type='file']");
      if (!control || !control.closest("#check, .ss-tool")) return;
      presses += 1;
      track("task_start", {
        press: control.tagName.toLowerCase(),
        attempt_id: `press-${presses}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`,
      });
    };
    document.addEventListener("click", onPress, true);
    document.addEventListener("change", onPress, true);
    return () => {
      document.removeEventListener("click", onPress, true);
      document.removeEventListener("change", onPress, true);
    };
  }, []);
  return null;
}
