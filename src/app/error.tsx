"use client";

import { Button } from "@/components/UI";

export default function RouteError({ reset }: { reset: () => void }) {
  return (
    <section className="panel skeuo-card" role="alert">
      <h2>This page couldn&apos;t load.</h2>
      <p>Your workspace is still open. Try loading this page again.</p>
      <Button onClick={reset}>Try again</Button>
    </section>
  );
}
