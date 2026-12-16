"use client";

import { Button, ButtonLink } from "@/components/ui/Button";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="mx-auto max-w-xl px-5 py-24 text-center">
      <p className="label-mono text-danger">Something went wrong</p>
      <h1 className="mt-3 text-3xl">We couldn&apos;t load this page</h1>
      <p className="mt-2 text-text-secondary">This is usually temporary. Your checks are safe.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Button onClick={reset}>Try again</Button>
        <ButtonLink href="/app" variant="secondary">Home</ButtonLink>
      </div>
    </main>
  );
}
