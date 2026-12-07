import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// The picture shown when a Trackr link is shared (LinkedIn, Facebook, Slack, X…).
// Rendered once at build time.
export const alt = "Trackr – track every job application, without the spreadsheet";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PANEL = "#16181d";
const ON_PANEL = "#ffffff";
const MUTED = "#b7bbc6";
const ACCENT = "#9db0ff";
const CHIPS = [
  { label: "Applied", color: "#dce5fb", jobs: ["Spotify · Backend Intern", "Klarna · Data Analyst"] },
  { label: "Interviewed", color: "#fcebc9", jobs: ["Volvo Cars · UX Intern"] },
  { label: "Offer", color: "#d8f0e2", jobs: ["IKEA · PM Trainee"] },
];

export default async function OpengraphImage() {
  const font = (file: string) => readFile(join(process.cwd(), "public/fonts", file));
  const [bold, extraBold, semiBold, logo] = await Promise.all([
    font("PlusJakartaSans_700Bold.ttf"),
    font("PlusJakartaSans_800ExtraBold.ttf"),
    font("PlusJakartaSans_600SemiBold.ttf"),
    readFile(join(process.cwd(), "public/icons/logo-mark-light.svg"), "utf8"),
  ]);
  const logoSrc = `data:image/svg+xml;base64,${Buffer.from(logo).toString("base64")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: PANEL,
          padding: "64px 72px",
          fontFamily: "Jakarta",
          color: ON_PANEL,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> */}
          <img src={logoSrc} width={52} height={52} alt="" />
          <span style={{ fontSize: 40, fontWeight: 800, letterSpacing: -1 }}>Trackr</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 74, fontWeight: 800, lineHeight: 1.04, letterSpacing: -2.6 }}>
            <span>Track every application,</span>
            <span>
              <span style={{ color: ACCENT }}>without</span>&nbsp;the spreadsheet.
            </span>
          </div>
          <span style={{ fontSize: 30, fontWeight: 600, color: MUTED }}>
            Free job &amp; internship tracker · CVs and letters in one place
          </span>
        </div>

        <div style={{ display: "flex", gap: 18 }}>
          {CHIPS.map((column) => (
            <div key={column.label} style={{ display: "flex", flexDirection: "column", gap: 10, width: 330 }}>
              <span
                style={{
                  display: "flex",
                  alignSelf: "flex-start",
                  background: column.color,
                  color: PANEL,
                  fontSize: 20,
                  fontWeight: 700,
                  padding: "6px 14px",
                  borderRadius: 999,
                }}
              >
                {column.label}
              </span>
              {column.jobs.map((job) => (
                <span
                  key={job}
                  style={{
                    display: "flex",
                    background: "#ffffff",
                    color: PANEL,
                    fontSize: 20,
                    fontWeight: 600,
                    padding: "12px 16px",
                    borderRadius: 14,
                  }}
                >
                  {job}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Jakarta", data: semiBold, weight: 600, style: "normal" },
        { name: "Jakarta", data: bold, weight: 700, style: "normal" },
        { name: "Jakarta", data: extraBold, weight: 800, style: "normal" },
      ],
    },
  );
}
