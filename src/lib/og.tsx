import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { site } from "@/content/site";
import { palette } from "@/design/tokens";
import { linePath } from "@/lib/line";

export const ogSize = { width: 1200, height: 630 };
const t = palette.light;

/** Share image: the title in the display face, with the Unfolding Line beside it. */
export async function ogImage(eyebrow: string, title: string) {
  const font = await readFile(join(process.cwd(), "src/assets/InstrumentSerif-Regular.ttf"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: t.bg,
          color: t.ink,
          fontFamily: "Instrument Serif",
        }}
      >
        <svg
          width="520"
          height="650"
          viewBox="-500 -500 1000 1250"
          style={{ position: "absolute", right: 60, top: 20 }}
        >
          <path d={linePath()} fill="none" stroke={t.ink} strokeWidth="3" />
        </svg>
        <div style={{ fontSize: 30, letterSpacing: 1 }}>{eyebrow}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: title.length > 40 ? 76 : 112, lineHeight: 1, maxWidth: 860, letterSpacing: -2 }}>
            {title}
          </div>
          <div style={{ fontSize: 30, color: t.muted }}>{`${site.role}. ${site.location}.`}</div>
        </div>
      </div>
    ),
    { ...ogSize, fonts: [{ name: "Instrument Serif", data: font, style: "normal", weight: 400 }] },
  );
}
