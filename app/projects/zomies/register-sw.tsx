"use client";

import { useEffect } from "react";

export function RegisterZomiesSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    const hadController = Boolean(navigator.serviceWorker.controller);
    void navigator.serviceWorker.register("/zomies-sw.js", {
      scope: "/projects/zomies",
      updateViaCache: "none",
    });
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!hadController) return;
      window.location.reload();
    });
  }, []);

  return null;
}
