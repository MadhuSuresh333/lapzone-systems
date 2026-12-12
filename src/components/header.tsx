"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Search,
  Sun,
  Moon,
  User,
  Menu,
  X,
  ShieldCheck,
  LogOut,
  Languages,
  GitCompareArrows,
} from "lucide-react";
import { useApp } from "./providers";
import { SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/types";

interface HeaderProps {
  userEmail?: string | null;
  userName?: string | null;
  userRole?: UserRole | null;
}

export function SiteHeader({ userEmail, userName, userRole }: HeaderProps) {
  const { lang, toggleLang, t, theme, toggleTheme, compareItems, toast } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);

  const navLinks = [
    { href: "/", label: t.nav.home },
    { href: "/products", label: t.nav.products },
    { href: "/services", label: t.nav.services },
    { href: "/feedback", label: t.nav.feedback },
    { href: "/support", label: t.nav.support },
  ];

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    setMobileOpen(false);
    router.push(q ? `/products?q=${encodeURIComponent(q)}` : "/products");
  };

  const handleSignOut = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setAccountOpen(false);
      setMobileOpen(false);
      toast({ title: "Signed out", description: "You have been signed out safely.", variant: "info" });
      router.push("/");
      router.refresh();
    } catch {
      toast({ title: "Sign out failed", description: "Please try again.", variant: "error" });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Brand Logo */}
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            aria-hidden="true"
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="12" rx="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M2 20h20" strokeLinecap="round" />
            </svg>
          </span>
          <div className="leading-tight">
            <span className="font-display text-lg font-bold tracking-tight">
              {SITE_CONFIG.shortName}
            </span>
            <span className="hidden text-[11px] font-medium text-muted-foreground sm:block">
              Systems Sales &amp; Service
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {navLinks.map((item) => {
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-secondary text-foreground font-semibold"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Search Input (Desktop) */}
        <form onSubmit={handleSearch} className="relative hidden max-w-xs flex-1 md:block" role="search">
          <label htmlFor="header-search" className="sr-only">
            {t.nav.searchPlaceholder}
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            id="header-search"
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder={t.nav.searchPlaceholder}
            className="h-9 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </form>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {compareItems.length > 0 && (
            <Link
              href="/compare"
              className="hidden items-center gap-1 rounded-xl border bg-card px-2.5 py-1.5 text-xs font-semibold hover:bg-muted sm:inline-flex"
              aria-label={`Compare ${compareItems.length} products`}
            >
              <GitCompareArrows className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              <span>{compareItems.length}</span>
            </Link>
          )}

          {/* Language Toggle */}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={toggleLang}
            aria-label={lang === "en" ? "Switch language to Tamil" : "Switch language to English"}
            className="h-9 gap-1.5 px-2.5 text-xs"
          >
            <Languages className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === "en" ? "தமிழ்" : "EN"}</span>
          </Button>

          {/* Theme Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleTheme}
            aria-label={theme === "light" ? "Switch to dark theme" : "Switch to light theme"}
            className="h-9 w-9"
          >
            {theme === "light" ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </Button>

          {/* Account Menu (Desktop) */}
          <div className="relative hidden sm:block">
            {userEmail ? (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setAccountOpen((o) => !o)}
                  aria-expanded={accountOpen}
                  aria-haspopup="menu"
                  className="h-9 gap-1.5"
                >
                  <User className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span className="max-w-[100px] truncate">
                    {userName || userEmail.split("@")[0]}
                  </span>
                </Button>
                {accountOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-56 rounded-2xl border bg-card p-2 shadow-elevated"
                  >
                    <div className="border-b px-3 py-2">
                      <p className="truncate text-xs font-semibold">{userName || "Account"}</p>
                      <p className="truncate text-[11px] text-muted-foreground">{userEmail}</p>
                    </div>
                    <Link
                      href="/account"
                      role="menuitem"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-muted"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      {t.nav.account}
                    </Link>
                    {userRole === "admin" && (
                      <Link
                        href="/admin"
                        role="menuitem"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-primary hover:bg-muted"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        {t.nav.admin}
                      </Link>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleSignOut}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm text-destructive hover:bg-muted"
                    >
                      <LogOut className="h-4 w-4" aria-hidden="true" />
                      {t.nav.signOut}
                    </button>
                  </div>
                )}
              </>
            ) : (
              <Button asChild size="sm" className="h-9">
                <Link href="/login">{t.nav.signIn}</Link>
              </Button>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            className="h-9 w-9 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t bg-background px-4 pb-5 pt-3 lg:hidden">
          <form onSubmit={handleSearch} className="relative mb-3" role="search">
            <label htmlFor="mobile-search" className="sr-only">
              {t.nav.searchPlaceholder}
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              id="mobile-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="h-10 w-full rounded-xl border border-input bg-card pl-9 pr-3 text-sm"
            />
          </form>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
              >
                {item.label}
              </Link>
            ))}
            {compareItems.length > 0 && (
              <Link
                href="/compare"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
              >
                <span>{t.products.compareBarTitle}</span>
                <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-semibold text-primary">
                  {compareItems.length}
                </span>
              </Link>
            )}
            <div className="my-2 border-t" />
            {userEmail ? (
              <>
                <Link
                  href="/account"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2.5 text-sm font-medium hover:bg-muted"
                >
                  {t.nav.account} ({userName || userEmail})
                </Link>
                {userRole === "admin" && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-semibold text-primary hover:bg-muted"
                  >
                    {t.nav.admin}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-medium text-destructive hover:bg-muted"
                >
                  {t.nav.signOut}
                </button>
              </>
            ) : (
              <Button asChild className="mt-1 w-full">
                <Link href="/login" onClick={() => setMobileOpen(false)}>
                  {t.nav.signIn}
                </Link>
              </Button>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
