"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DICTIONARY, type Dictionary, type Lang } from "@/lib/i18n";
import { X, CheckCircle2, AlertCircle, Info } from "lucide-react";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: "success" | "error" | "info";
}

export interface CompareProductSummary {
  id: string;
  slug: string;
  name: string;
  price_inr: number;
  stock: number;
  ship_estimate: string;
  warranty: string | null;
  specs: Record<string, string>;
  imageUrl?: string;
  categoryName?: string;
}

export interface RecentlyViewedItem {
  id: string;
  slug: string;
  name: string;
  price_inr: number;
  stock: number;
  imageUrl?: string;
}

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: Dictionary;
  theme: "light" | "dark";
  toggleTheme: () => void;
  toast: (opts: Omit<ToastItem, "id">) => void;
  compareItems: CompareProductSummary[];
  toggleCompare: (item: CompareProductSummary) => void;
  removeCompare: (id: string) => void;
  clearCompare: () => void;
  recentlyViewed: RecentlyViewedItem[];
  addRecentlyViewed: (item: RecentlyViewedItem) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [compareItems, setCompareItems] = useState<CompareProductSummary[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewedItem[]>([]);

  useEffect(() => {
    try {
      const savedLang = localStorage.getItem("kaveri_lang");
      if (savedLang === "en" || savedLang === "ta") {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
      }
      const isDark = document.documentElement.classList.contains("dark");
      setTheme(isDark ? "dark" : "light");

      const savedCompare = localStorage.getItem("kaveri_compare");
      if (savedCompare) {
        const parsed = JSON.parse(savedCompare);
        if (Array.isArray(parsed)) setCompareItems(parsed.slice(0, 3));
      }

      const savedRecent = localStorage.getItem("kaveri_recent");
      if (savedRecent) {
        const parsed = JSON.parse(savedRecent);
        if (Array.isArray(parsed)) setRecentlyViewed(parsed.slice(0, 6));
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      localStorage.setItem("kaveri_lang", next);
      document.documentElement.lang = next;
    } catch {
      // Ignore
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === "en" ? "ta" : "en");
  }, [lang, setLang]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.classList.toggle("dark", next === "dark");
      try {
        localStorage.setItem("kaveri_theme", next);
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const toast = useCallback((opts: Omit<ToastItem, "id">) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev.slice(-3), { ...opts, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const toggleCompare = useCallback(
    (item: CompareProductSummary) => {
      setCompareItems((prev) => {
        const exists = prev.some((p) => p.id === item.id);
        let next: CompareProductSummary[];
        if (exists) {
          next = prev.filter((p) => p.id !== item.id);
        } else if (prev.length >= 3) {
          toast({
            title: "Compare limit reached",
            description: "You can compare up to 3 products side by side. Remove one first.",
            variant: "info",
          });
          return prev;
        } else {
          next = [...prev, item];
        }
        try {
          localStorage.setItem("kaveri_compare", JSON.stringify(next));
        } catch {
          // Ignore
        }
        return next;
      });
    },
    [toast]
  );

  const removeCompare = useCallback((id: string) => {
    setCompareItems((prev) => {
      const next = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem("kaveri_compare", JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const clearCompare = useCallback(() => {
    setCompareItems([]);
    try {
      localStorage.removeItem("kaveri_compare");
    } catch {
      // Ignore
    }
  }, []);

  const addRecentlyViewed = useCallback((item: RecentlyViewedItem) => {
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== item.id);
      const next = [item, ...filtered].slice(0, 6);
      try {
        localStorage.setItem("kaveri_recent", JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const t = DICTIONARY[lang] as Dictionary;

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t,
        theme,
        toggleTheme,
        toast,
        compareItems,
        toggleCompare,
        removeCompare,
        clearCompare,
        recentlyViewed,
        addRecentlyViewed,
      }}
    >
      {children}

      {/* Accessible Toast Viewport */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-20 right-4 z-50 flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 md:bottom-6"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            role="status"
            className="flex items-start gap-3 rounded-2xl border bg-card p-4 text-card-foreground shadow-elevated"
          >
            {item.variant === "success" && (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" aria-hidden="true" />
            )}
            {item.variant === "error" && (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
            )}
            {item.variant === "info" && (
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold">{item.title}</p>
              {item.description && (
                <p className="mt-0.5 text-xs text-muted-foreground">{item.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== item.id))}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProviders");
  }
  return ctx;
}
