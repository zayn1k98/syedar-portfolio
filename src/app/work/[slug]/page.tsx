import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { caseStudies } from "@/content/case-studies";
import { CaseHero, Related, SignOff } from "@/components/case/Parts";
import { layouts } from "@/components/case/layouts";

// Every case study is prerendered, so navigation waits for the finished page rather than
// showing a shell first. Links to these pages prefetch them in full (see ActThree, Related).
export const instant = false;

export function generateStaticParams() {
  return caseStudies.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const study = caseStudies.find((c) => c.slug === slug);
  if (!study) return {};
  const url = `/work/${slug}`;
  return {
    title: study.title,
    description: study.summary,
    alternates: { canonical: url },
    openGraph: { type: "article", title: study.title, description: study.hook, url },
  };
}

export default async function CaseStudyPage({ params }: PageProps<"/work/[slug]">) {
  const { slug } = await params;
  const study = caseStudies.find((c) => c.slug === slug);
  const Layout = layouts[slug];
  if (!study || !Layout) notFound();
  return (
    <article>
      <CaseHero study={study} />
      <Layout study={study} />
      <Related slug={slug} />
      <SignOff />
    </article>
  );
}
