"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { WifiOff, Cookie } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SystemBanners() {
  const [offline, setOffline] = useState(false);
  const [consentVisible, setConsentVisible] = useState(false);

  useEffect(() => {
    setOffline(!navigator.onLine);
    const onOffline = () => setOffline(true);
    const onOnline = () => setOffline(false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);

    try {
      const choice = localStorage.getItem("kaveri_cookie_consent");
      if (!choice) setConsentVisible(true);
    } catch {
      // Ignore
    }

    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
  }, []);

  const handleConsent = (value: "accepted" | "essential") => {
    try {
      localStorage.setItem("kaveri_cookie_consent", value);
    } catch {
      // Ignore
    }
    setConsentVisible(false);
  };

  return (
    <>
      {offline && (
        <div
          role="status"
          aria-live="assertive"
          className="flex items-center justify-center gap-2 bg-warning px-4 py-2 text-center text-xs font-semibold text-warning-foreground"
        >
          <WifiOff className="h-4 w-4" aria-hidden="true" />
          <span>You appear to be offline. Some live stock and booking actions need a connection.</span>
        </div>
      )}

      {consentVisible && (
        <aside
          aria-label="Cookie preferences"
          className="fixed bottom-16 left-4 right-4 z-40 mx-auto max-w-2xl rounded-2xl border bg-card p-4 shadow-elevated md:bottom-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
              <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
              <p>
                We use essential cookies for sign-in sessions and saved preferences.{" "}
                <Link href="/privacy" className="font-semibold text-foreground underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => handleConsent("essential")}
              >
                Essential only
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={() => handleConsent("accepted")}
              >
                Accept
              </Button>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}
