"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ThemeChange from "../shared/ThemeChange";

export function BrandMark() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect
        x="1.5"
        y="1.5"
        width="17"
        height="17"
        rx="4.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M6 7.5H14M6 10.5H11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="13.5" cy="13" r="1.5" className="fill-accent-brand" />
    </svg>
  );
}

function HomePageHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [mobileMenuOpen]);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-40 h-16 border-b border-border bg-background/85 backdrop-blur-md"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="flex items-center gap-2.5 font-semibold tracking-tight text-foreground"
        >
          <BrandMark />
          <span className="text-base">AIO Chat</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          <Link
            href="#capabilities"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Capabilities
          </Link>
          <Link
            href="#workflow"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Workflow
          </Link>
          <Link
            href="/contexts"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Contexts
          </Link>
          <div className="flex items-center gap-2 pl-2">
            <ThemeChange />
            <Link
              prefetch={true}
              href="/chat"
              className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-accent-brand px-4 text-sm font-medium text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98]"
            >
              Open Workspace
            </Link>
          </div>
        </nav>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeChange />
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border text-foreground transition-colors hover:bg-accent"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" strokeWidth={1.75} />
            ) : (
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            )}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="border-b border-border bg-background px-4 py-4 shadow-sm md:hidden"
          >
            <nav className="flex flex-col gap-3">
              <Link
                href="#capabilities"
                className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                Capabilities
              </Link>
              <Link
                href="#workflow"
                className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                Workflow
              </Link>
              <Link
                href="/contexts"
                className="rounded-lg px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                onClick={() => setMobileMenuOpen(false)}
              >
                Contexts
              </Link>
              <Link
                prefetch={true}
                href="/chat"
                className="mt-1 inline-flex h-10 items-center justify-center whitespace-nowrap rounded-lg bg-accent-brand px-4 text-sm font-medium text-accent-brand-foreground transition-transform active:scale-[0.98]"
                onClick={() => setMobileMenuOpen(false)}
              >
                Open Workspace
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default HomePageHeader;
