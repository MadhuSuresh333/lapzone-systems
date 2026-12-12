"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { loginSchema, registerSchema, forgotPasswordSchema } from "@/lib/validators";
import { createClient } from "@/lib/supabase/client";
import { getSiteUrl, SITE_CONFIG } from "@/lib/site-config";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { useApp } from "./providers";

type Mode = "login" | "register" | "forgot";

export function AuthCard({ initialMode = "login" }: { initialMode?: Mode }) {
  const { t, toast } = useApp();
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") || "/";
  const nextPath = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/";

  const [mode, setMode] = useState<Mode>(initialMode);
  const [showPassword, setShowPassword] = useState(false);
  const [serverMsg, setServerMsg] = useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", phone: "", email: "", password: "" },
  });

  const forgotForm = useForm<z.infer<typeof forgotPasswordSchema>>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  const handleLogin = async (values: z.infer<typeof loginSchema>) => {
    setServerMsg(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerMsg({ type: "error", text: json.error || "Sign in failed" });
        return;
      }
      toast({ title: "Welcome back", description: "Signed in successfully.", variant: "success" });
      const target =
        nextPath === "/" && json.role === "admin" ? "/admin" : nextPath;
      router.push(target);
      router.refresh();
    } catch {
      setServerMsg({ type: "error", text: "Network error. Please try again." });
    }
  };

  const handleRegister = async (values: z.infer<typeof registerSchema>) => {
    setServerMsg(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerMsg({ type: "error", text: json.error || "Registration failed" });
        return;
      }
      if (json.needsEmailConfirmation) {
        setServerMsg({
          type: "success",
          text: "Account created! Please check your email inbox to confirm your address before signing in.",
        });
      } else {
        toast({ title: "Account created", description: "Welcome to Lapzone Systems Sales & Service.", variant: "success" });
        router.push(nextPath);
        router.refresh();
      }
    } catch {
      setServerMsg({ type: "error", text: "Network error. Please try again." });
    }
  };

  const handleForgot = async (values: z.infer<typeof forgotPasswordSchema>) => {
    setServerMsg(null);
    try {
      const res = await fetch("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const json = await res.json();
      if (!res.ok) {
        setServerMsg({ type: "error", text: json.error || "Could not send reset email" });
        return;
      }
      setServerMsg({
        type: "success",
        text: "If an account exists for that email, a password reset link has been sent.",
      });
    } catch {
      setServerMsg({ type: "error", text: "Network error. Please try again." });
    }
  };

  const handleGoogleSignIn = async () => {
    setServerMsg(null);
    try {
      const supabase = createClient();
      const base = getSiteUrl() || window.location.origin;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${base}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });
      if (error) {
        setServerMsg({
          type: "error",
          text: "Google sign-in is not enabled on this project yet. Please use email & password.",
        });
      }
    } catch {
      setServerMsg({ type: "error", text: "Could not start Google sign-in." });
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-3xl border bg-card p-6 shadow-elevated sm:p-8">
        <div className="flex items-center gap-2 text-xs font-semibold text-primary">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>{SITE_CONFIG.brandName}</span>
        </div>

        <h1 className="mt-2 font-display text-2xl font-bold sm:text-3xl">
          {mode === "login"
            ? t.auth.signInTitle
            : mode === "register"
            ? t.auth.signUpTitle
            : t.auth.forgotTitle}
        </h1>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 rounded-xl bg-muted p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            onClick={() => {
              setMode("login");
              setServerMsg(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === "login" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            {t.auth.signInCta}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            onClick={() => {
              setMode("register");
              setServerMsg(null);
            }}
            className={`rounded-lg py-2 text-xs font-semibold transition-colors ${
              mode === "register" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground"
            }`}
          >
            {t.auth.createAccountCta}
          </button>
        </div>

        {serverMsg && (
          <div
            role="alert"
            aria-live="polite"
            className={`mt-4 rounded-xl p-3 text-xs font-medium ${
              serverMsg.type === "error"
                ? "bg-destructive/10 text-destructive"
                : "bg-success/10 text-success"
            }`}
          >
            {serverMsg.text}
          </div>
        )}

        {/* LOGIN */}
        {mode === "login" && (
          <form onSubmit={loginForm.handleSubmit(handleLogin)} noValidate className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="login-email">Email address</Label>
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...loginForm.register("email")}
              />
              {loginForm.formState.errors.email && (
                <p role="alert" className="text-xs text-destructive">
                  {loginForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="login-password">Password</Label>
                <button
                  type="button"
                  onClick={() => {
                    setMode("forgot");
                    setServerMsg(null);
                  }}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  className="pr-10"
                  {...loginForm.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {loginForm.formState.errors.password && (
                <p role="alert" className="text-xs text-destructive">
                  {loginForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={loginForm.formState.isSubmitting}
            >
              {loginForm.formState.isSubmitting ? "Signing in..." : t.auth.signInCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        )}

        {/* REGISTER */}
        {mode === "register" && (
          <form
            onSubmit={registerForm.handleSubmit(handleRegister)}
            noValidate
            className="mt-5 space-y-4"
          >
            <div className="space-y-1.5">
              <Label htmlFor="reg-name">Full name</Label>
              <Input
                id="reg-name"
                autoComplete="name"
                placeholder="e.g. Priya Natarajan"
                {...registerForm.register("fullName")}
              />
              {registerForm.formState.errors.fullName && (
                <p role="alert" className="text-xs text-destructive">
                  {registerForm.formState.errors.fullName.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-phone">Mobile number (optional)</Label>
              <Input
                id="reg-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98400 12345"
                {...registerForm.register("phone")}
              />
              {registerForm.formState.errors.phone && (
                <p role="alert" className="text-xs text-destructive">
                  {registerForm.formState.errors.phone.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-email">Email address</Label>
              <Input
                id="reg-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                {...registerForm.register("email")}
              />
              {registerForm.formState.errors.email && (
                <p role="alert" className="text-xs text-destructive">
                  {registerForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="reg-password">Password (min 8 chars)</Label>
              <div className="relative">
                <Input
                  id="reg-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  className="pr-10"
                  {...registerForm.register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {registerForm.formState.errors.password && (
                <p role="alert" className="text-xs text-destructive">
                  {registerForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={registerForm.formState.isSubmitting}
            >
              {registerForm.formState.isSubmitting ? "Creating account..." : t.auth.createAccountCta}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        )}

        {/* FORGOT PASSWORD */}
        {mode === "forgot" && (
          <form onSubmit={forgotForm.handleSubmit(handleForgot)} noValidate className="mt-5 space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="forgot-email">Account email address</Label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="you@example.com"
                {...forgotForm.register("email")}
              />
              {forgotForm.formState.errors.email && (
                <p role="alert" className="text-xs text-destructive">
                  {forgotForm.formState.errors.email.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={forgotForm.formState.isSubmitting}
            >
              {forgotForm.formState.isSubmitting ? "Sending..." : "Send reset link"}
            </Button>

            <button
              type="button"
              onClick={() => setMode("login")}
              className="block w-full text-center text-xs font-medium text-muted-foreground hover:text-foreground"
            >
              Back to sign in
            </button>
          </form>
        )}

        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" />
          <span>or</span>
          <span className="h-px flex-1 bg-border" />
        </div>

        <div className="space-y-2.5">
          <Button type="button" variant="outline" className="w-full" onClick={handleGoogleSignIn}>
            Continue with Google
          </Button>
          <Button asChild variant="ghost" className="w-full text-muted-foreground">
            <Link href={nextPath}>{t.auth.continueGuest}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
