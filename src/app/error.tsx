"use client";

import { useEffect } from "react";
import { Notice } from "@/components/Notice";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Notice label="Error" title="Something came loose.">
      <p>This page hit a problem while loading. Trying again usually fixes it.</p>
      <button type="button" onClick={() => retry()}>
        Try again
      </button>
      {/* A full page load on purpose: the app's own state may be what broke. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/">Back to the start</a>
    </Notice>
  );
}
