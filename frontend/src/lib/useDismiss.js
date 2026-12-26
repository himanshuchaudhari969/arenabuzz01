"use client";

import { useEffect, useRef } from "react";

// For small menus: calls close() on Escape or on a click outside the element that gets the returned ref.
export function useDismiss(open, close) {
  const box = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && close();
    const onClick = (e) => !box.current?.contains(e.target) && close();
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open, close]);

  return box;
}
