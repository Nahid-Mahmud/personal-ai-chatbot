"use client";

import { useGetMeQuery } from "@/redux/features/auth/auth.api";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import ThemeChange from "../shared/ThemeChange";

export function BrandMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="1.5" y="1.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M6 7.5H14M6 10.5H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="13.5" cy="13" r="1.5" className="fill-accent-brand" />
    </svg>
  );
}

function HomePageHeader() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { data: currentUser } = useGetMeQuery(undefined, { skip: !mounted });

  useEffect(() => {
    setMounted(true);
  }, []);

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
    <header ref={headerRef} className="sticky top-0 z-40 h-14 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-display font-semibold tracking-tight text-foreground">
          <BrandMark />
          <span className="text-base">AIO Chat</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Primary navigation">
          <Link href="#capabilities" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Capabilities
          </Link>
          <Link href="#workflow" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Signal Path
          </Link>
          <Link href="#specs" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Architecture
          </Link>
          <Link href="/contexts" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Contexts
          </Link>
          <div className="flex items-center gap-2 border-l border-border pl-4">
            <ThemeChange />
            {mounted && !currentUser && (
              <Link
                href="/login"
                className="inline-flex h-8 items-center justify-center whitespace-nowrap rounded-md border border-border px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                Sign in
              </Link>
            )}
            <Link
              prefetch={false}
              href="/chat"
              className="inline-flex h-8 items-center justify-center whitespace-nowrap rounded-md bg-accent-brand px-3.5 text-xs font-medium text-accent-brand-foreground transition-transform hover:opacity-90 active:scale-[0.98]"
            >
              Open Chat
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
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-border text-foreground transition-colors hover:bg-accent"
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
            initial={reduceMotion ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="border-b border-border bg-background px-4 py-4 md:hidden"
          >
            <nav className="flex flex-col gap-3" aria-label="Mobile navigation">
              <Link
                href="#capabilities"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Capabilities
              </Link>
              <Link
                href="#workflow"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Signal Path
              </Link>
              <Link
                href="#specs"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Architecture
              </Link>
              <Link
                href="/contexts"
                onClick={() => setMobileMenuOpen(false)}
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Contexts
              </Link>
              {mounted && !currentUser && (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="mt-1 inline-flex h-9 items-center justify-center rounded-md border border-border px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  Sign in
                </Link>
              )}
              <Link
                prefetch={true}
                href="/chat"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-1 inline-flex h-9 items-center justify-center rounded-md bg-accent-brand px-4 text-sm font-medium text-accent-brand-foreground"
              >
                Open Chat
              </Link>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

export default HomePageHeader;
