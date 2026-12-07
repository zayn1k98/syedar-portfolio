import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif, Pinyon_Script } from "next/font/google";
import { features } from "@/config";
import { site } from "@/content/site";
import { palette, themeScript, tokenCss } from "@/design/tokens";
import { Nav } from "@/components/Nav";
import { PageTransition, Providers } from "@/components/Providers";
import "./globals.css";

const display = Instrument_Serif({
  variable: "--font-instrument-serif",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  display: "swap",
});
// The signature in the header. An open-licensed English roundhand in the manner of Edwardian Script;
// "block" because a logo should not flash in another face first.
const script = Pinyon_Script({ variable: "--font-pinyon", weight: "400", subsets: ["latin"], display: "block" });
const sans = Geist({ variable: "--font-geist-sans", subsets: ["latin"], display: "swap" });
const mono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
  description: site.description,
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, locale: "en_GB", url: "/" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: palette.light.bg },
    { media: "(prefers-color-scheme: dark)", color: palette.dark.bg },
  ],
};

// Only confirmed facts go in here. Contact links join `sameAs` once they are filled in.
const person = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: site.name,
  jobTitle: site.role,
  url: site.url,
  address: { "@type": "PostalAddress", addressLocality: "Bangalore", addressCountry: "IN" },
  knowsAbout: [...site.stack.primary, ...site.stack.also],
  ...(site.contact.email ? { email: site.contact.email } : {}),
  sameAs: [site.contact.linkedin, site.contact.github].filter(Boolean),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${script.variable} ${sans.variable} ${mono.variable}${features.motion ? "" : " no-motion"}`}
      suppressHydrationWarning
    >
      <head>
        <style dangerouslySetInnerHTML={{ __html: tokenCss }} />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* Without JavaScript nothing waits for a scroll-linked reveal. */}
        <noscript>
          <style>{`[data-reveal],[data-words] span{opacity:1!important;transform:none!important}[data-thread]{clip-path:none!important}`}</style>
        </noscript>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person) }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Providers>
          <Nav />
          <main id="main" tabIndex={-1}>
            <PageTransition>{children}</PageTransition>
          </main>
        </Providers>
      </body>
    </html>
  );
}
