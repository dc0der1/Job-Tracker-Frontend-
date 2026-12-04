import "server-only";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { ReportResponse } from "./api";
import { REPORT_COLUMNS, formatLongDate, formatMonth, reportRow } from "./report";

// A4 landscape, in points.
const PAGE = { width: 841.89, height: 595.28 };
const MARGIN = 40;
const FONT_SIZE = 9;
const LINE = 12;
const CELL_PAD = 6;
/** Share of the table's width per column, in REPORT_COLUMNS order. */
const WIDTHS = [0.09, 0.16, 0.2, 0.12, 0.08, 0.23, 0.12];

const INK = rgb(0.09, 0.09, 0.11);
const MUTED = rgb(0.42, 0.42, 0.47);
const RULE = rgb(0.86, 0.86, 0.88);

/**
 * The standard PDF fonts only cover Western European letters (å, ä, ö, é…).
 * Anything else, such as emoji, is left out so the export never fails.
 */
const WIN_ANSI_EXTRAS = new Set("€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ");
function printable(text: string): string {
  return Array.from(text.normalize("NFC").replace(/[\r\n\t]+/g, " "))
    .map((ch) => {
      const code = ch.codePointAt(0)!;
      return (code >= 0x20 && code <= 0x7e) || (code >= 0xa0 && code <= 0xff) || WIN_ANSI_EXTRAS.has(ch) ? ch : "";
    })
    .join("")
    .replace(/ {2,}/g, " ")
    .trim();
}

/** Splits text into lines that fit `width`, breaking long words (such as links) too. */
function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const fits = (s: string) => font.widthOfTextAtSize(s, size) <= width;
  const lines: string[] = [];
  let line = "";
  for (const word of printable(text).split(" ").filter(Boolean)) {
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

/** The month's applications as a printable table, for Arbetsförmedlingen's activity report. */
export async function reportPdf(report: ReportResponse, username: string): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const monthName = formatMonth(report.month);
  doc.setTitle(`Job applications – ${monthName}`);
  doc.setCreator("Trackr");
  doc.setProducer("Trackr");

  const tableWidth = PAGE.width - 2 * MARGIN;
  const widths = WIDTHS.map((share) => share * tableWidth);
  const xs = widths.map((_, i) => MARGIN + widths.slice(0, i).reduce((a, b) => a + b, 0));

  let page: PDFPage;
  let y = 0;
  const pages: PDFPage[] = [];

  const text = (p: PDFPage, s: string, x: number, atY: number, f = font, size = FONT_SIZE, color = INK) =>
    p.drawText(printable(s), { x, y: atY, font: f, size, color });

  const drawRow = (cells: string[], f: PDFFont, color = INK) => {
    const wrapped = cells.map((cell, i) => wrap(cell, f, FONT_SIZE, widths[i] - CELL_PAD));
    const height = Math.max(...wrapped.map((l) => l.length)) * LINE + CELL_PAD;
    return {
      height,
      draw: () => {
        wrapped.forEach((lines, i) => lines.forEach((l, j) => text(page, l, xs[i], y - FONT_SIZE - j * LINE, f, FONT_SIZE, color)));
        y -= height;
        page.drawLine({ start: { x: MARGIN, y: y + CELL_PAD / 2 }, end: { x: PAGE.width - MARGIN, y: y + CELL_PAD / 2 }, thickness: 0.5, color: RULE });
      },
    };
  };

  const newPage = (first: boolean) => {
    page = doc.addPage([PAGE.width, PAGE.height]);
    pages.push(page);
    y = PAGE.height - MARGIN;
    if (first) {
      text(page, `Job applications – ${monthName}`, MARGIN, y - 16, bold, 16);
      y -= 34;
      const count = report.applications.length;
      text(
        page,
        `${username} · ${count} ${count === 1 ? "application" : "applications"} · For the activity report to Arbetsförmedlingen, due by ${formatLongDate(report.deadline)}`,
        MARGIN,
        y,
        font,
        10,
        MUTED,
      );
      y -= 24;
    }
    drawRow([...REPORT_COLUMNS], bold).draw();
    y -= 2;
  };

  newPage(true);
  if (report.applications.length === 0) {
    text(page!, `No applications with an applied date in ${monthName}.`, MARGIN, y - FONT_SIZE - 4, font, 10, MUTED);
  }
  for (const app of report.applications) {
    const row = drawRow(reportRow(app), font);
    if (y - row.height < MARGIN + 20) newPage(false);
    row.draw();
  }

  pages.forEach((p, i) => {
    const label = `Made with Trackr · Page ${i + 1} of ${pages.length}`;
    text(p, label, PAGE.width - MARGIN - font.widthOfTextAtSize(label, 8), MARGIN - 16, font, 8, MUTED);
  });

  return doc.save();
}
