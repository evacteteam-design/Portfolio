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
  verified,
  onToken,
}: {
  siteKey: string;
  verified: boolean;
  onToken: (token: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);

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
        onToken(token);
      },
      "expired-callback": () => onToken(""),
      "error-callback": () => {
        onToken("");
        setScriptFailed(true);
      },
    });

    return () => turnstile.remove(widgetId);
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
      <div ref={containerRef} />
      {scriptFailed ? (
        <p role="alert" className="text-sm text-[var(--av-color-danger)]">
          Security verification couldn&apos;t load. Refresh the page and try again.
        </p>
      ) : !verified && (
        <p className="text-sm text-[var(--av-color-muted)]">
          Complete the security check before generating a brief.
        </p>
      )}
    </div>
  );
}
