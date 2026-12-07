import type { Metadata } from "next";
import Link from "next/link";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Notice label="404" title="This thread doesn't lead anywhere.">
      <p>The page you were looking for isn&rsquo;t here. It may have moved, or the address may be slightly off.</p>
      <Link href="/">Back to the start</Link>
      <Link href="/#work">See the work</Link>
    </Notice>
  );
}
