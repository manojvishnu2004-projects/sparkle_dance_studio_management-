"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, FileSpreadsheet, FileText, BarChart3 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { Card, PageHeader, btnPrimaryCls, btnSecondaryCls, inputCls, labelCls } from "@/components/ui";
import { exportToExcel, exportToPdf, ExportColumn } from "@/lib/export";

const REPORT_TYPES = [
  { id: "total_students", label: "Total Student Report" },
  { id: "active_inactive", label: "Active & Inactive Student Report" },
  { id: "new_admissions", label: "New Admission Report" },
  { id: "batch_wise", label: "Batch-Wise Student Report" },
  { id: "instructor_wise", label: "Instructor-Wise Student Report" },
  { id: "daily_attendance", label: "Daily Attendance Report" },
  { id: "monthly_attendance", label: "Monthly Attendance Report" },
  { id: "student_progress", label: "Student Progress Report" },
  { id: "event_participation", label: "Event Participation Report" },
  { id: "enquiry_conversion", label: "Enquiry Conversion Report" },
  { id: "student_growth", label: "Student Growth Report" },
] as const;

export default function ReportsPage() {
  const [selectedType, setSelectedType] = useState<string>("total_students");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [title, setTitle] = useState("Total Student Report");
  const [columns, setColumns] = useState<ExportColumn[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);

  const loadReport = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ type: selectedType });
    if (from) params.set("from", from);
    if (to) params.set("to", to);

    const res = await fetch(`/api/reports?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setTitle(data.title);
      setColumns(data.columns || []);
      setRows(data.rows || []);
    }
    setLoading(false);
  }, [selectedType, from, to]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadReport();
    }, 0);
    return () => clearTimeout(t);
  }, [loadReport]);

  return (
    <AppShell>
      <PageHeader
        title="Reports & Analytics Centre"
        subtitle="Generate live database-driven operational reports and export to PDF or Excel (.xlsx)."
        actions={
          <>
            <button
              onClick={() => exportToExcel(`danceflow-${selectedType}`, title, columns, rows)}
              disabled={rows.length === 0}
              className={btnSecondaryCls}
            >
              <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
              Export Excel
            </button>
            <button
              onClick={() =>
                exportToPdf(
                  `danceflow-${selectedType}`,
                  title,
                  `Records: ${rows.length}${from || to ? ` • Range: ${from || "Start"} to ${to || "Today"}` : ""}`,
                  columns,
                  rows
                )
              }
              disabled={rows.length === 0}
              className={btnPrimaryCls}
            >
              <FileText className="h-4 w-4" />
              Export PDF
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Report Selector Sidebar */}
        <Card className="p-3 h-fit space-y-1">
          <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Select Report Module
          </p>
          {REPORT_TYPES.map((r) => (
            <button
              key={r.id}
              onClick={() => setSelectedType(r.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2.5 cursor-pointer transition-colors ${
                selectedType === r.id
                  ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              <BarChart3 className="h-4 w-4 shrink-0" />
              {r.label}
            </button>
          ))}
        </Card>

        {/* Report Viewer */}
        <div className="lg:col-span-3 space-y-4">
          <Card className="p-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">{title}</h2>
              <p className="text-xs text-slate-500">
                Showing {rows.length} live database records
              </p>
            </div>
            <div className="flex flex-wrap gap-3 items-end">
              <div>
                <label className={labelCls}>From Date</label>
                <input
                  type="date"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>To Date</label>
                <input
                  type="date"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className={inputCls}
                />
              </div>
              {(from || to) && (
                <button
                  onClick={() => {
                    setFrom("");
                    setTo("");
                  }}
                  className={btnSecondaryCls}
                >
                  Clear Dates
                </button>
              )}
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    {columns.map((c) => (
                      <th key={c.key} className="py-3 px-4">
                        {c.header}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loading ? (
                    <tr>
                      <td colSpan={Math.max(1, columns.length)} className="py-12 text-center text-slate-400">
                        Generating report from database...
                      </td>
                    </tr>
                  ) : rows.length === 0 ? (
                    <tr>
                      <td colSpan={Math.max(1, columns.length)} className="py-12 text-center text-slate-400">
                        No records match this report filter.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50">
                        {columns.map((c) => (
                          <td key={c.key} className="py-3 px-4 text-slate-700">
                            {String(row[c.key] ?? "—")}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>All metrics computed directly from live PostgreSQL/SQLite tables</span>
              <span className="inline-flex items-center gap-1 font-semibold text-violet-700">
                <Download className="h-3.5 w-3.5" /> Ready for PDF & Excel export
              </span>
            </div>
          </Card>
        </div>
      </div>
    </AppShell>
  );
}
