import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <p className="font-mono text-sm font-bold text-primary">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold sm:text-4xl">Page not found</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        The product, service, or page you were looking for could not be found or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Back to home</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/products">Browse products</Link>
        </Button>
      </div>
    </div>
  );
}
