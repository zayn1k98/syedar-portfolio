import { site } from "@/content/site";
import { ogImage, ogSize } from "@/lib/og";

export const alt = `${site.name}: ${site.tagline}`;
export const size = ogSize;
export const contentType = "image/png";

export default function Image() {
  return ogImage(site.name, site.tagline);
}
