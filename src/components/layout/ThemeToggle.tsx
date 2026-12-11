"use client";

import { useEffect, useState } from "react";
import { Moon, Sun, Monitor } from "lucide-react";

type Theme = "light" | "dark" | "system";

function readTheme(): Theme {
  try {
    return (localStorage.getItem("topchesswebsites-theme") as Theme | null) ?? "system";
  } catch { return "system"; }
}

function applyTheme(value: Theme) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", value === "dark" || (value === "system" && prefersDark));
}

export function ThemeToggle({ label = "Tema" }: { label?: string }) {
  const [theme, setTheme] = useState<Theme>(() => typeof window === "undefined" ? "system" : readTheme());

  useEffect(() => { applyTheme(theme); }, [theme]);

  function choose(value: Theme) {
    setTheme(value);
    try { localStorage.setItem("topchesswebsites-theme", value); } catch { /* private mode */ }
    applyTheme(value);
  }

  const Icon = theme === "dark" ? Moon : theme === "light" ? Sun : Monitor;
  return <button type="button" aria-label={label} title={label} onClick={() => choose(theme === "light" ? "dark" : theme === "dark" ? "system" : "light")} className="inline-flex h-9 w-9 items-center justify-center rounded-md border bg-background hover:bg-muted"><Icon className="h-4 w-4" aria-hidden="true" /></button>;
}
