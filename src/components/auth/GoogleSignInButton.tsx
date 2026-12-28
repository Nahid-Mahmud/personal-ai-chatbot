"use client";

import { useTheme } from "next-themes";
import { useEffect, useRef } from "react";

interface GoogleCredentialResponse {
  credential?: string;
}

interface GoogleIdentityAccounts {
  id: {
    initialize: (config: {
      client_id: string;
      callback: (response: GoogleCredentialResponse) => void;
    }) => void;
    renderButton: (
      parent: HTMLElement,
      options: {
        type: "standard";
        theme: "outline" | "filled_black";
        size: "large";
        text: "continue_with" | "signin_with" | "signup_with";
        shape: "rectangular";
        width: number;
      }
    ) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleIdentityAccounts;
    };
  }
}

const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";

interface GoogleSignInButtonProps {
  text?: "continue_with" | "signin_with" | "signup_with";
  disabled?: boolean;
  onCredential: (idToken: string) => void;
}

export default function GoogleSignInButton({
  text = "continue_with",
  disabled = false,
  onCredential,
}: GoogleSignInButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) return;
    let active = true;

    const render = () => {
      if (!active || !containerRef.current || !window.google?.accounts?.id) return;
      containerRef.current.innerHTML = "";
      window.google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        callback: (response) => {
          if (response.credential) {
            callbackRef.current(response.credential);
          }
        },
      });
      const width = Math.max(240, Math.min(360, containerRef.current.clientWidth || 356));
      window.google.accounts.id.renderButton(containerRef.current, {
        type: "standard",
        theme: resolvedTheme === "dark" ? "filled_black" : "outline",
        size: "large",
        text,
        shape: "rectangular",
        width,
      });
    };

    if (window.google?.accounts?.id) {
      render();
      return () => {
        active = false;
      };
    }

    const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SCRIPT_SRC}"]`);
    if (existing) {
      existing.addEventListener("load", render);
      return () => {
        active = false;
        existing.removeEventListener("load", render);
      };
    }

    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.addEventListener("load", render);
    document.head.appendChild(script);

    return () => {
      active = false;
      script.removeEventListener("load", render);
    };
  }, [resolvedTheme, text]);

  if (!GOOGLE_CLIENT_ID) {
    return null;
  }

  return (
    <div
      className={disabled ? "pointer-events-none opacity-60" : undefined}
      aria-disabled={disabled || undefined}
    >
      <div ref={containerRef} className="flex min-h-[40px] w-full justify-center" />
    </div>
  );
}

export const isGoogleAuthConfigured = Boolean(GOOGLE_CLIENT_ID);
