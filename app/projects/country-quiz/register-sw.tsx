"use client";

import { useEffect } from "react";

export function RegisterCountryQuizSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;

    void navigator.serviceWorker.register("/country-quiz-sw.js", {
      scope: "/projects/country-quiz",
      updateViaCache: "none",
    });
  }, []);

  return null;
}
