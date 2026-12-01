"use client";

import { useAppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AI_MODELS, DEFAULT_MODEL_ID } from "@/data/models";
import { selectContext } from "@/redux/features/chatContextSlice";
import { setModel } from "@/redux/features/chatModelSlice";
import { RootState } from "@/redux/store";
import { Github, Linkedin, Menu, PlusCircle } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AddContextModal } from "../context/AddContextModal";
import ThemeChange from "../shared/ThemeChange";

export function ChatHeader() {
  const [isAddContextModalOpen, setIsAddContextModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const appShell = useAppShell();

  const selectedModelFromReduxStore = useSelector((state: RootState) => state.model.model);
  const contextsFromReduxStore = useSelector((state: RootState) => state?.context?.contexts);
  const selectedContextFromReduxStore = useSelector((state: RootState) => state?.context?.selectedContext);
  const useLocalAi = useSelector((state: RootState) => state.localAi.localAi);

  const dispatch = useDispatch();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!selectedModelFromReduxStore) {
      dispatch(setModel({ model: DEFAULT_MODEL_ID }));
    }
  }, [selectedModelFromReduxStore, dispatch]);

  useEffect(() => {
    if (!selectedContextFromReduxStore && contextsFromReduxStore && contextsFromReduxStore.length > 0) {
      dispatch(selectContext({ id: contextsFromReduxStore[0]?.id }));
    }
  }, [contextsFromReduxStore, selectedContextFromReduxStore, dispatch]);

  const handleContextChange = (contextId: string) => {
    dispatch(selectContext({ id: contextId }));
  };

  const handleModelChange = (model: string) => {
    dispatch(setModel({ model }));
  };

  const activeModelValue = mounted ? selectedModelFromReduxStore || DEFAULT_MODEL_ID : "";
  const activeContextValue = mounted ? selectedContextFromReduxStore || "" : "";

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur-sm">
      <div className="mx-auto flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          {appShell && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={appShell.openMobileMenu}
              aria-label="Open navigation menu"
              className="h-9 w-9 shrink-0 rounded-lg lg:hidden"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          )}

          <Select disabled={useLocalAi || !mounted} value={activeModelValue} onValueChange={handleModelChange}>
            <SelectTrigger className="h-9 w-full rounded-lg sm:w-[230px]" aria-label="Select AI model">
              <SelectValue placeholder="Select model" />
            </SelectTrigger>
            <SelectContent>
              {AI_MODELS.map((model) => (
                <SelectItem key={model.id} value={model.model}>
                  {model.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex w-full items-center gap-1.5 sm:w-auto">
            <Select disabled={!mounted} value={activeContextValue} onValueChange={handleContextChange}>
              <SelectTrigger className="h-9 w-full rounded-lg sm:w-[190px]" aria-label="Select conversation context">
                <SelectValue placeholder="Select context" />
              </SelectTrigger>
              <SelectContent>
                {contextsFromReduxStore.map((context: { id: string; title: string; content: string }) => (
                  <SelectItem key={context.id} value={context.id}>
                    {context.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsAddContextModalOpen(true)}
              aria-label="Add new context"
              title="Add new context"
              className="h-9 w-9 shrink-0 rounded-lg transition-transform hover:bg-accent active:scale-[0.98]"
            >
              <PlusCircle className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Link
            target="_blank"
            href="https://www.linkedin.com/in/md-nahid-mahmud/"
            rel="noopener noreferrer"
            aria-label="Developer LinkedIn"
          >
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg" asChild={false}>
              <Linkedin className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </Link>
          <Link
            target="_blank"
            href="https://github.com/Nahid-Mahmud/personal-ai-chatbot"
            rel="noopener noreferrer"
            aria-label="Source on GitHub"
          >
            <Button variant="ghost" size="icon" className="h-9 w-9 rounded-lg" asChild={false}>
              <Github className="h-4 w-4" strokeWidth={1.75} />
            </Button>
          </Link>
          <ThemeChange />
        </div>
      </div>

      <AddContextModal isOpen={isAddContextModalOpen} onClose={() => setIsAddContextModalOpen(false)} />
    </header>
  );
}
