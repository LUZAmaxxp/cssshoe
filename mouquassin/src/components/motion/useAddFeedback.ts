"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type AddState = "idle" | "added";

export function useAddFeedback(holdMs = 2000) {
  const [state, setState] = useState<AddState>("idle");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const trigger = useCallback(() => {
    setState("added");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState("idle"), holdMs);
  }, [holdMs]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return { state, trigger, isAdded: state === "added" };
}
