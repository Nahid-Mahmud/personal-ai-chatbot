"use client";

import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "../ui/button";

function ThemeChange() {
  const { setTheme, resolvedTheme } = useTheme();

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      aria-label="Toggle color theme"
      className="h-9 w-9 rounded-lg text-foreground transition-transform hover:bg-accent active:scale-[0.98]"
    >
      <Sun className="hidden h-4 w-4 dark:block" strokeWidth={1.75} />
      <Moon className="block h-4 w-4 dark:hidden" strokeWidth={1.75} />
      <span className="sr-only">Toggle color theme</span>
    </Button>
  );
}

export default ThemeChange;
