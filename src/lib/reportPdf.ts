import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import fontkit from "@pdf-lib/fontkit";
import { PDFDocument, rgb, type PDFFont, type PDFPage, type RGB } from "pdf-lib";
import type { ReportApplicationResponse, ReportResponse } from "./api";
import { WORK_MODE_LABELS, badgeColor, sourceHref, type WorkMode } from "./jobs";
import { formatLongDate, formatMonth } from "./report";

export type PdfTheme = "light" | "dark";

// A4 landscape, in points. Positions below are measured from the top of the page.
const W = 841.89;
const H = 595.28;
const M = 36;

const hex = (value: string): RGB => {
  const n = parseInt(value.slice(1), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** The website's colours (globals.css), light and dark. */
const THEMES = {
  light: {
    page: "#ffffff", card: "#ffffff", ink: "#16181d", muted: "#5e6370", border: "#e4e1d8",
    head: "#f6f4ef", accent: "#2f4bd6",
    modes: { ON_SITE: "#dce5fb", REMOTE: "#d8f0e2", HYBRID: "#fcebc9" },
    logo: { tile: "#16181D", bars: "#F6F4EF", dot: "#7C93F2" },
  },
  dark: {
    page: "#121317", card: "#1b1d22", ink: "#edece8", muted: "#9a9fab", border: "#30333b",
    head: "#23262c", accent: "#8c9dff",
    modes: { ON_SITE: "#25335a", REMOTE: "#1d3f2e", HYBRID: "#4b3b1b" },
    logo: { tile: "#F6F4EF", bars: "#16181D", dot: "#2F4BD6" },
  },
} satisfies Record<PdfTheme, unknown>;

type Colors = (typeof THEMES)[PdfTheme];

/** Trackr's mark (public/icons/logo-mark.svg), drawn as vectors so it stays sharp. */
const LOGO = {
  tile: "M22 0H8C3.58172 0 0 3.58172 0 8V22C0 26.4183 3.58172 30 8 30H22C26.4183 30 30 26.4183 30 22V8C30 3.58172 26.4183 0 22 0Z",
  bars: [
    "M11 10C11 8.89543 10.1046 8 9 8C7.89543 8 7 8.89543 7 10V20C7 21.1046 7.89543 22 9 22C10.1046 22 11 21.1046 11 20V10Z",
    "M17 10C17 8.89543 16.1046 8 15 8C13.8954 8 13 8.89543 13 10V15C13 16.1046 13.8954 17 15 17C16.1046 17 17 16.1046 17 15V10Z",
  ],
  dot: "M23 10C23 8.89543 22.1046 8 21 8C19.8954 8 19 8.89543 19 10V11C19 12.1046 19.8954 13 21 13C22.1046 13 23 12.1046 23 11V10Z",
};

const COLUMNS = ["Date", "Employer", "Job title", "Location", "Work mode", "Source", "Board"] as const;
/** Share of the table's width per column. */
const SHARES = [0.11, 0.17, 0.21, 0.12, 0.1, 0.17, 0.12];
const CELL_X = 10;
const CELL_Y = 10;
const SIZE = 9.5;
const LINE = 13;
const HEAD_H = 28;
const BADGE = 15;

// ---------- Fonts: the website's Plus Jakarta Sans, from public/fonts ----------

const WEIGHTS = { regular: "400Regular", semibold: "600SemiBold", bold: "700Bold", extrabold: "800ExtraBold" } as const;
type Weight = keyof typeof WEIGHTS;

let fontFiles: Promise<Record<Weight, Uint8Array>> | null = null;
function loadFontFiles() {
  fontFiles ??= Promise.all(
    (Object.keys(WEIGHTS) as Weight[]).map(async (weight) => {
      const file = path.join(process.cwd(), "public", "fonts", `PlusJakartaSans_${WEIGHTS[weight]}.ttf`);
      return [weight, new Uint8Array(await readFile(file))] as const;
    }),
  ).then((entries) => Object.fromEntries(entries) as Record<Weight, Uint8Array>);
  return fontFiles;
}

/** Leaves out characters the font can't draw (e.g. emoji), so they don't show as empty boxes. */
function makePrintable(regular: Uint8Array) {
  const font = fontkit.create(regular as unknown as Buffer);
  return (text: string) =>
    Array.from(text.normalize("NFC").replace(/[\r\n\t]+/g, " "))
      .filter((ch) => ch === " " || font.hasGlyphForCodePoint(ch.codePointAt(0)!))
      .join("")
      .replace(/ {2,}/g, " ")
      .trim();
}

// ---------- Drawing helpers ----------

/** A rounded rectangle as an SVG path, (0,0) at the top left. */
const roundedRect = (w: number, h: number, r: number) =>
  `M ${r} 0 H ${w - r} A ${r} ${r} 0 0 1 ${w} ${r} V ${h - r} A ${r} ${r} 0 0 1 ${w - r} ${h} H ${r} A ${r} ${r} 0 0 1 0 ${h - r} V ${r} A ${r} ${r} 0 0 1 ${r} 0 Z`;

/** Splits text into lines that fit `width`, breaking long words (such as links) too. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const fits = (s: string) => font.widthOfTextAtSize(s, size) <= width;
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ").filter(Boolean)) {
    const candidate = line ? `${line} ${word}` : word;
    if (fits(candidate)) {
      line = candidate;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    let rest = word;
    while (!fits(rest)) {
      let cut = rest.length - 1;
      while (cut > 1 && !fits(rest.slice(0, cut))) cut--;
      lines.push(rest.slice(0, cut));
      rest = rest.slice(cut);
    }
    line = rest;
  }
  if (line) lines.push(line);
  return lines.length > 0 ? lines : [""];
}

const shortDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
};

type Cell = { lines: string[]; font: PDFFont; color: RGB };
type Row = { app: ReportApplicationResponse; cells: Cell[]; height: number };

/**
 * The month's applications as a styled table, for the activity report to
 * Arbetsförmedlingen: Trackr's logo and font, in the website's light or dark colours.
 */
export async function reportPdf(report: ReportResponse, username: string, theme: PdfTheme = "light"): Promise<Uint8Array> {
  const c: Colors = THEMES[theme];
  const files = await loadFontFiles();
  const printable = makePrintable(files.regular);

  const doc = await PDFDocument.create();
  doc.registerFontkit(fontkit);
  const [regular, semibold, bold, extrabold] = await Promise.all(
    (["regular", "semibold", "bold", "extrabold"] as const).map((w) => doc.embedFont(files[w], { subset: true })),
  );

  const monthName = formatMonth(report.month);
  doc.setTitle(`Job applications – ${monthName}`);
  doc.setAuthor(username);
  doc.setCreator("Trackr");
  doc.setProducer("Trackr");

  const tableX = M;
  const tableW = W - 2 * M;
  const widths = SHARES.map((share) => share * tableW);
  const xs = widths.map((_, i) => tableX + widths.slice(0, i).reduce((a, b) => a + b, 0));

  // ----- Page-level drawing (positions measured from the top) -----
  const pages: PDFPage[] = [];
  let page!: PDFPage;

  const text = (s: string, x: number, top: number, font: PDFFont, size: number, color: RGB) =>
    page.drawText(s, { x, y: H - top - size * 0.8, font, size, color });
  const textRight = (s: string, right: number, top: number, font: PDFFont, size: number, color: RGB) =>
    text(s, right - font.widthOfTextAtSize(s, size), top, font, size, color);
  const shape = (svgPath: string, x: number, top: number, fill: RGB, border?: RGB, scale = 1) =>
    page.drawSvgPath(svgPath, { x, y: H - top, color: fill, scale, ...(border ? { borderColor: border, borderWidth: 0.75 } : {}) });

  const logo = (x: number, top: number, size: number) => {
    const scale = size / 30;
    shape(LOGO.tile, x, top, hex(c.logo.tile), undefined, scale);
    LOGO.bars.forEach((bar) => shape(bar, x, top, hex(c.logo.bars), undefined, scale));
    shape(LOGO.dot, x, top, hex(c.logo.dot), undefined, scale);
  };

  const newPage = () => {
    page = doc.addPage([W, H]);
    pages.push(page);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: hex(c.page) });
  };

  // ----- First page header -----
  newPage();
  logo(M, M, 22);
  text("Trackr", M + 30, M + 3.5, extrabold, 15, hex(c.ink));
  textRight("Activity report for Arbetsförmedlingen", W - M, M + 6, regular, 9, hex(c.muted));

  text("Job applications", M, 80, bold, 24, hex(c.ink));
  text(monthName, M, 112, semibold, 13, hex(c.accent));

  const count = report.applications.length;
  const chips: [string, string][] = [
    ["NAME", printable(username) || "–"],
    ["APPLICATIONS", String(count)],
    ["REPORT DUE BY", formatLongDate(report.deadline)],
  ];
  const chipW = 180;
  chips.forEach(([label, value], i) => {
    const x = M + i * (chipW + 10);
    shape(roundedRect(chipW, 46, 10), x, 140, hex(c.card), hex(c.border));
    text(label, x + 12, 149, bold, 7, hex(c.muted));
    text(value, x + 12, 163, semibold, 11, hex(c.ink));
  });
  let top = 206;

  // ----- Table -----
  const rows: Row[] = report.applications.map((app) => {
    const source = app.source ? printable(app.source) : "";
    const cellTexts: [string, PDFFont, RGB, number][] = [
      [shortDate(app.appliedDate), regular, hex(c.ink), 0],
      [printable(app.company), semibold, hex(c.ink), BADGE + 6],
      [printable(app.position), semibold, hex(c.ink), 0],
      [printable(app.location ?? "") || "–", regular, hex(c.ink), 0],
      ["", regular, hex(c.ink), 0], // work mode: drawn as a pill
      [source || "–", regular, source && sourceHref(source) ? hex(c.accent) : hex(c.ink), 0],
      [printable(app.board), regular, hex(c.muted), 0],
    ];
    const cells = cellTexts.map(([s, font, color, indent], i) => ({
      lines: s ? wrap(s, font, SIZE, widths[i] - 2 * CELL_X - indent) : [""],
      font,
      color,
    }));
    const height = Math.max(BADGE, ...cells.map((cell) => cell.lines.length * LINE)) + 2 * CELL_Y;
    return { app, cells, height };
  });

  const footerTop = H - M + 10;
  const bottomLimit = footerTop - 14;

  /** Draws the card, header and rows that fit from `top`; returns how many were drawn. */
  const drawTable = (from: number): number => {
    let end = from;
    let height = HEAD_H;
    while (end < rows.length && top + height + rows[end].height <= bottomLimit) height += rows[end++].height;
    if (end === from && from < rows.length) height += rows[end++].height; // a row taller than a page still gets drawn

    shape(roundedRect(tableW, height, 12), tableX, top, hex(c.card), hex(c.border));
    // Header band: rounded at the top only.
    shape(`M 12 0 H ${tableW - 12} A 12 12 0 0 1 ${tableW} 12 V ${HEAD_H} H 0 V 12 A 12 12 0 0 1 12 0 Z`, tableX, top, hex(c.head));
    page.drawLine({
      start: { x: tableX, y: H - top - HEAD_H },
      end: { x: tableX + tableW, y: H - top - HEAD_H },
      thickness: 0.75,
      color: hex(c.border),
    });
    COLUMNS.forEach((label, i) => text(label.toUpperCase(), xs[i] + CELL_X, top + 10.5, bold, 7, hex(c.muted)));

    let rowTop = top + HEAD_H;
    for (let r = from; r < end; r++) {
      const row = rows[r];
      row.cells.forEach((cell, i) => {
        const indent = i === 1 ? BADGE + 6 : 0;
        cell.lines.forEach((line, j) =>
          text(line, xs[i] + CELL_X + indent, rowTop + CELL_Y + 1.5 + j * LINE, cell.font, SIZE, cell.color),
        );
      });
      // The company's coloured initial, as on the board.
      const initial = printable(row.app.company).charAt(0).toUpperCase() || "?";
      const bx = xs[1] + CELL_X;
      shape(roundedRect(BADGE, BADGE, 4), bx, rowTop + CELL_Y - 1, hex(badgeColor(row.app.company)));
      const iw = bold.widthOfTextAtSize(initial, 8);
      text(initial, bx + (BADGE - iw) / 2, rowTop + CELL_Y + 3, bold, 8, rgb(1, 1, 1));
      // Work mode as a pill.
      if (row.app.workMode) {
        const label = WORK_MODE_LABELS[row.app.workMode as WorkMode];
        const pw = semibold.widthOfTextAtSize(label, 8) + 14;
        shape(roundedRect(pw, 15, 7.5), xs[4] + CELL_X, rowTop + CELL_Y - 1, hex(c.modes[row.app.workMode as WorkMode]));
        text(label, xs[4] + CELL_X + 7, rowTop + CELL_Y + 3, semibold, 8, hex(c.ink));
      } else {
        text("–", xs[4] + CELL_X, rowTop + CELL_Y + 1.5, regular, SIZE, hex(c.ink));
      }
      rowTop += row.height;
      if (r < end - 1) {
        page.drawLine({
          start: { x: tableX + 1, y: H - rowTop },
          end: { x: tableX + tableW - 1, y: H - rowTop },
          thickness: 0.5,
          color: hex(c.border),
        });
      }
    }
    return end - from;
  };

  if (rows.length === 0) {
    shape(roundedRect(tableW, 90, 12), tableX, top, hex(c.card), hex(c.border));
    const message = `No applications with an applied date in ${monthName}.`;
    text(message, tableX + (tableW - semibold.widthOfTextAtSize(message, 12)) / 2, top + 30, semibold, 12, hex(c.ink));
    const hint = "Jobs are counted here when their “Applied on” date is in this month.";
    text(hint, tableX + (tableW - regular.widthOfTextAtSize(hint, 9.5)) / 2, top + 50, regular, 9.5, hex(c.muted));
  } else {
    let drawn = drawTable(0);
    while (drawn < rows.length) {
      newPage();
      logo(M, M, 16);
      text("Trackr", M + 22, M + 2, extrabold, 11, hex(c.ink));
      textRight(`Job applications – ${monthName}`, W - M, M + 3, regular, 9, hex(c.muted));
      top = M + 34;
      drawn += drawTable(drawn);
    }
  }

  // ----- Footer on every page -----
  pages.forEach((p, i) => {
    page = p;
    text("Made with Trackr", M, footerTop, regular, 8, hex(c.muted));
    textRight(`Page ${i + 1} of ${pages.length}`, W - M, footerTop, regular, 8, hex(c.muted));
  });

  return doc.save();
}
