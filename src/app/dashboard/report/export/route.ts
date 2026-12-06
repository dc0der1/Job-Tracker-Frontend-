import { NextResponse, type NextRequest } from "next/server";
import { getAccount } from "@/lib/account";
import { isMonth, lastMonth, reportCsv, reportFileName } from "@/lib/report";
import { reportPdf } from "@/lib/reportPdf";
import { getReport } from "@/lib/reportServer";

/** Downloads a month's report: /dashboard/report/export?month=2026-10&format=pdf|csv[&theme=light|dark]. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const month = isMonth(params.get("month")) ? params.get("month")! : lastMonth();
  const format = params.get("format") === "csv" ? "csv" : "pdf";
  const theme = params.get("theme") === "dark" ? "dark" : "light";

  const result = await getReport(month);
  if (!result.ok) {
    // Free accounts and failures go back to the page, which explains what happened.
    return NextResponse.redirect(new URL(`/dashboard/report?month=${month}`, request.url));
  }

  const disposition = `attachment; filename="${reportFileName(month, format)}"`;
  if (format === "csv") {
    return new Response(reportCsv(result.report), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": disposition, "Cache-Control": "no-store" },
    });
  }
  const account = await getAccount();
  const bytes = await reportPdf(result.report, account.ok ? account.account.username : "", theme);
  return new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": disposition, "Cache-Control": "no-store" },
  });
}
