"use client";

import { useCallback, useEffect, useState } from "react";
import type { AdminReportResult, AdminReportType } from "@/types/finance-api";
import type { ApiResponse } from "@/types/enquiry-api";
import { inr } from "@/utils/format";

const REPORT_OPTIONS: { value: AdminReportType; label: string }[] = [
  { value: "receipts", label: "Customer Receipts Report" },
  { value: "booking-finance", label: "Booking-Wise Financial Report" },
  { value: "staff-payments", label: "Staff Salary & Payments Report" },
  { value: "commissions", label: "Consultancy Commission Report" },
  { value: "outstanding", label: "Outstanding Balances Report" },
  { value: "period-summary", label: "Period-Wise Financial Summary" },
];

export default function ReportsPage() {
  const [type, setType] = useState<AdminReportType>("receipts");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [page, setPage] = useState(1);

  const [report, setReport] = useState<AdminReportResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams({
        type,
        page: String(page),
        pageSize: "25",
      });
      if (fromDate) params.set("from", fromDate);
      if (toDate) params.set("to", toDate);

      try {
        const res = await fetch(`/api/admin/reports?${params.toString()}`, {
          cache: "no-store",
          signal,
        });
        const json = (await res.json()) as ApiResponse<AdminReportResult>;
        if (!res.ok || !json.success) {
          throw new Error(!json.success ? json.error.message : "Failed to load report.");
        }
        setReport(json.data);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "Failed to load report.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [type, fromDate, toDate, page],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadReport(controller.signal);
    return () => controller.abort();
  }, [loadReport]);

  const exportCsvUrl = (() => {
    const params = new URLSearchParams({ type, format: "csv" });
    if (fromDate) params.set("from", fromDate);
    if (toDate) params.set("to", toDate);
    return `/api/admin/reports?${params.toString()}`;
  })();

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl">Financial Reports</h1>
          <p className="text-xs text-stone-500">
            All figures come from persisted PostgreSQL records using Asia/Kolkata (IST) date boundaries.
          </p>
        </div>
        <a href={exportCsvUrl} download={`salem-bouncers-${type}.csv`} className="btn btn-sm">
          Export CSV
        </a>
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-100 px-3 py-2 text-xs font-medium text-red-800">
          {error}
        </p>
      )}

      <div className="card mb-4 grid gap-3 sm:grid-cols-3">
        <select
          className="input"
          value={type}
          onChange={(e) => {
            setType(e.target.value as AdminReportType);
            setPage(1);
          }}
        >
          {REPORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <input
          type="date"
          className="input"
          aria-label="From date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(1);
          }}
        />
        <input
          type="date"
          className="input"
          aria-label="To date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(1);
          }}
        />
      </div>

      {report && (
        <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Object.entries(report.totals).map(([key, val]) => (
            <div key={key} className="card">
              <p className="text-[11px] uppercase text-stone-500">{key.replace(/([A-Z])/g, " $1")}</p>
              <p className="font-display text-2xl">{inr(val)}</p>
            </div>
          ))}
        </div>
      )}

      <div className="card overflow-x-auto">
        {loading && !report ? (
          <p className="py-8 text-center text-sm text-stone-500">Generating report…</p>
        ) : !report || report.rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-stone-500">No records found for this report period.</p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr>
                {report.columns.map((c) => (
                  <th key={c.key} className="th">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {report.rows.map((row, idx) => (
                <tr key={idx}>
                  {report.columns.map((c) => {
                    const val = row[c.key];
                    const formatted =
                      val === null || val === undefined || val === ""
                        ? "—"
                        : c.key.endsWith("Inr") && typeof val === "number"
                          ? inr(val)
                          : String(val);
                    return (
                      <td key={c.key} className="td">
                        {formatted}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {report && report.pagination.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t pt-3 text-xs text-stone-600">
            <span>
              Page {report.pagination.page} of {report.pagination.totalPages} ({report.pagination.total} records)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                className="btn-o btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </button>
              <button
                type="button"
                className="btn-o btn-sm"
                disabled={page >= report.pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
