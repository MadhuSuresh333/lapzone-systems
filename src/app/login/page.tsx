import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthCard } from "@/components/auth-card";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Sign in or Create Account",
  description: "Sign in to track your bookings, support tickets, and saved products.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-16">
          <Skeleton className="h-[460px] w-full rounded-3xl" />
        </div>
      }
    >
      <AuthCard />
    </Suspense>
  );
}
