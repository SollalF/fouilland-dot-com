"use client";

import { useEffect } from "react";

export function RegisterZomiesSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    void navigator.serviceWorker.register("/zomies-sw.js", {
      scope: "/projects/zomies",
      updateViaCache: "none",
    });
  }, []);

  return null;
}
