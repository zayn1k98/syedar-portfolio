import { NextResponse, type NextRequest } from "next/server";
import { caseStudies } from "@/content/case-studies";

// An unknown case-study address is settled here, before rendering starts. Left to the page,
// the response has already begun (status 200, empty shell) by the time notFound() is reached,
// and a reader without JavaScript gets a blank page. Rewriting to a path no route matches
// serves the real 404 page with a 404 status.
const slugs = new Set(caseStudies.map((c) => c.slug));

export function proxy(request: NextRequest) {
  const slug = request.nextUrl.pathname.split("/")[2];
  if (!slugs.has(slug)) return NextResponse.rewrite(new URL("/not-found", request.url));
}

// Covers the page and its share image (/work/<slug>/opengraph-image).
export const config = { matcher: "/work/:path*" };
