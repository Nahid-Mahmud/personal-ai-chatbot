"use client";

import { BrandMark } from "@/components/home/HomePageHeader";
import { resetChat } from "@/redux/features/chatSlice";
import { MessageSquare, Plus, SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useDispatch } from "react-redux";
import NavItem from "./NavItem";

interface SidebarProps {
  onNavigate?: () => void;
}

export default function Sidebar({ onNavigate }: SidebarProps) {
  const dispatch = useDispatch();
  const pathname = usePathname();
  const router = useRouter();

  const handleNewChat = () => {
    if (pathname !== "/chat") {
      router.push("/chat");
    }
    dispatch(resetChat());
    onNavigate?.();
  };

  return (
    <div className="flex h-full w-full flex-col bg-card text-card-foreground">
      <div className="flex flex-1 flex-col overflow-y-auto p-4">
        <Link
          href="/"
          onClick={onNavigate}
          className="mb-6 flex items-center gap-2.5 px-2 py-1 font-semibold tracking-tight text-foreground"
        >
          <BrandMark />
          <span className="text-base">AIO Chat</span>
        </Link>

        <nav className="space-y-1" onClick={onNavigate}>
          <NavItem
            icon={<MessageSquare className="h-4 w-4" strokeWidth={1.75} />}
            label="Chat"
            url="/chat"
          />
          <NavItem
            icon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />}
            label="Contexts"
            url="/contexts"
          />
        </nav>
      </div>

      <div className="border-t border-border p-4">
        <button
          type="button"
          onClick={handleNewChat}
          className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-border bg-background px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" strokeWidth={1.75} />
          <span>New Chat</span>
        </button>
      </div>
    </div>
  );
}
