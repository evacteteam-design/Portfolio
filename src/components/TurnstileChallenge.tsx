"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

interface TurnstileOptions {
  sitekey: string;
  size: "normal" | "compact";
  action: string;
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => void;
}

interface TurnstileAPI {
  render: (container: HTMLElement, options: TurnstileOptions) => string;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileAPI;
  }
}

export function TurnstileChallenge({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    const turnstile = window.turnstile;
    const container = containerRef.current;
    if (!scriptReady || !turnstile || !container) return;

    const widgetId = turnstile.render(container, {
      sitekey: siteKey,
      size: container.clientWidth < 300 ? "compact" : "normal",
      action: "ux_architect",
      callback: token => {
        setScriptFailed(false);
        setExpired(false);
        onToken(token);
      },
      "expired-callback": () => {
        onToken("");
        setExpired(true);
      },
      "error-callback": () => {
        onToken("");
        setScriptFailed(true);
      },
    });

    return () => {
      onToken("");
      turnstile.remove(widgetId);
    };
  }, [onToken, scriptReady, siteKey]);

  return (
    <div className="mb-4 grid min-w-0 gap-2">
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        strategy="afterInteractive"
        onReady={() => {
          if (window.turnstile) setScriptReady(true);
          else setScriptFailed(true);
        }}
        onError={() => setScriptFailed(true)}
      />
      <div ref={containerRef} className="min-h-[65px]" />
      {scriptFailed ? (
        <p role="alert" className="text-sm text-[var(--av-color-danger)]">
          Verification couldn’t load. Check your connection or choose Work without AI.
        </p>
      ) : expired && (
        <p role="status" className="text-sm text-[var(--av-color-muted)]">
          Verification expired. Please check the box again.
        </p>
      )}
    </div>
  );
}
