"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  Clock,
  Download,
  Save,
  Calendar,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  PageHeader,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { toDateKey } from "@/lib/utils";
import { exportToExcel, exportToPdf } from "@/lib/export";

interface BatchOpt {
  id: string;
  batchCode: string;
  name: string;
  danceStyle: string;
}

interface RosterEntry {
  studentId: string;
  studentCode: string;
  fullName: string;
  level: string;
  status: "PRESENT" | "ABSENT" | "LEAVE";
  remarks: string;
  recordId: string | null;
}

interface HistoryRecord {
  id: string;
  dateKey: string;
  status: string;
  remarks?: string | null;
  student: { id: string; studentCode: string; fullName: string; danceStyle: string };
  batch: { id: string; name: string };
}

export default function AttendancePage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"mark" | "history">("mark");
  const [batches, setBatches] = useState<BatchOpt[]>([]);

  // Roll Call State
  const [selectedDate, setSelectedDate] = useState(toDateKey(new Date()));
  const [selectedBatchId, setSelectedBatchId] = useState("");
  const [roster, setRoster] = useState<RosterEntry[]>([]);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);

  // History / Monthly State
  const [monthFilter, setMonthFilter] = useState(toDateKey(new Date()).slice(0, 7));
  const [historyBatch, setHistoryBatch] = useState("ALL");
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    present: 0,
    absent: 0,
    leave: 0,
    percentage: 0,
  });

  useEffect(() => {
    fetch("/api/batches?status=ACTIVE")
      .then((r) => r.json())
      .then((d) => {
        const list = d.batches || [];
        setBatches(list);
        if (list.length > 0 && !selectedBatchId) {
          setSelectedBatchId(list[0].id);
        }
      });
  }, [selectedBatchId]);

  const loadRoster = useCallback(async () => {
    if (!selectedBatchId || !selectedDate) return;
    setLoadingRoster(true);
    const res = await fetch(
      `/api/attendance?batchId=${selectedBatchId}&dateKey=${selectedDate}`
    );
    if (res.ok) {
      const data = await res.json();
      setRoster(data.roster || []);
    }
    setLoadingRoster(false);
  }, [selectedBatchId, selectedDate]);

  useEffect(() => {
    if (tab !== "mark") return;
    const t = setTimeout(() => {
      void loadRoster();
    }, 0);
    return () => clearTimeout(t);
  }, [tab, loadRoster]);

  const loadHistory = useCallback(async () => {
    const params = new URLSearchParams();
    if (monthFilter) params.set("month", monthFilter);
    if (historyBatch !== "ALL") params.set("batchId", historyBatch);
    const res = await fetch(`/api/attendance?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setRecords(data.records || []);
      setSummary(data.summary || { total: 0, present: 0, absent: 0, leave: 0, percentage: 0 });
    }
  }, [monthFilter, historyBatch]);

  useEffect(() => {
    if (tab !== "history") return;
    const t = setTimeout(() => {
      void loadHistory();
    }, 0);
    return () => clearTimeout(t);
  }, [tab, loadHistory]);

  function updateEntry(studentId: string, status: "PRESENT" | "ABSENT" | "LEAVE") {
    setRoster((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, status } : r))
    );
  }

  function updateRemarks(studentId: string, remarks: string) {
    setRoster((prev) =>
      prev.map((r) => (r.studentId === studentId ? { ...r, remarks } : r))
    );
  }

  function markAll(status: "PRESENT" | "ABSENT" | "LEAVE") {
    setRoster((prev) => prev.map((r) => ({ ...r, status })));
  }

  async function saveAttendance() {
    if (!selectedBatchId || roster.length === 0) return;
    setSaving(true);
    const res = await fetch("/api/attendance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batchId: selectedBatchId,
        dateKey: selectedDate,
        entries: roster.map((r) => ({
          studentId: r.studentId,
          status: r.status,
          remarks: r.remarks,
        })),
      }),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      toast({ title: "Save failed", description: data.error, type: "error" });
      return;
    }

    toast({
      title: "Attendance Saved",
      description: `Recorded attendance for ${data.count} students on ${selectedDate}`,
    });
    loadRoster();
  }

  const presentCount = roster.filter((r) => r.status === "PRESENT").length;
  const absentCount = roster.filter((r) => r.status === "ABSENT").length;
  const leaveCount = roster.filter((r) => r.status === "LEAVE").length;

  const exportCols = [
    { header: "Date", key: "dateKey" },
    { header: "Student ID", key: "studentCode" },
    { header: "Student Name", key: "studentName" },
    { header: "Batch", key: "batchName" },
    { header: "Status", key: "status" },
    { header: "Remarks", key: "remarks" },
  ];

  const exportRows = records.map((r) => ({
    dateKey: r.dateKey,
    studentCode: r.student.studentCode,
    studentName: r.student.fullName,
    batchName: r.batch.name,
    status: r.status,
    remarks: r.remarks || "—",
  }));

  return (
    <AppShell>
      <PageHeader
        title="Attendance Management"
        subtitle="Mark daily batch attendance, review & edit previous records, and export attendance reports."
        actions={
          <div className="flex gap-2">
            <button
              onClick={() => setTab("mark")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                tab === "mark"
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              Daily Roll Call
            </button>
            <button
              onClick={() => setTab("history")}
              className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                tab === "history"
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              Monthly & History Reports
            </button>
          </div>
        }
      />

      {tab === "mark" ? (
        <div className="space-y-6">
          <Card className="p-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className={labelCls}>Select Date</label>
                <div className="relative">
                  <Calendar className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className={`${inputCls} pl-10`}
                  />
                </div>
              </div>

              <div>
                <label className={labelCls}>Select Batch</label>
                <select
                  value={selectedBatchId}
                  onChange={(e) => setSelectedBatchId(e.target.value)}
                  className={inputCls}
                >
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.batchCode})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2 justify-end">
                <button
                  type="button"
                  onClick={() => markAll("PRESENT")}
                  className={btnSecondaryCls}
                >
                  Mark All Present
                </button>
                <button
                  type="button"
                  onClick={saveAttendance}
                  disabled={saving || roster.length === 0}
                  className={btnPrimaryCls}
                >
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Attendance"}
                </button>
              </div>
            </div>

            {roster.length > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap gap-4 text-xs">
                <span className="font-semibold text-slate-700">
                  Total Students: {roster.length}
                </span>
                <span className="font-semibold text-emerald-700">
                  Present: {presentCount}
                </span>
                <span className="font-semibold text-rose-600">
                  Absent: {absentCount}
                </span>
                <span className="font-semibold text-amber-600">
                  Leave: {leaveCount}
                </span>
                <span className="text-slate-400 ml-auto">
                  Duplicate records per student, batch & date are automatically prevented.
                </span>
              </div>
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Student ID</th>
                    <th className="py-3 px-4">Student Name</th>
                    <th className="py-3 px-4">Attendance Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {loadingRoster ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        Loading batch roster...
                      </td>
                    </tr>
                  ) : roster.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-slate-400">
                        No active students assigned to this batch.
                      </td>
                    </tr>
                  ) : (
                    roster.map((entry) => (
                      <tr key={entry.studentId} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600">
                          {entry.studentCode}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-900">{entry.fullName}</p>
                          {entry.recordId && (
                            <span className="text-[10px] text-violet-600 font-medium">
                              Existing record (editing)
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="inline-flex rounded-xl border border-slate-200 p-1 bg-slate-50 gap-1">
                            {(
                              [
                                { key: "PRESENT", label: "Present", icon: CheckCircle2, active: "bg-emerald-600 text-white" },
                                { key: "ABSENT", label: "Absent", icon: XCircle, active: "bg-rose-600 text-white" },
                                { key: "LEAVE", label: "Leave", icon: Clock, active: "bg-amber-500 text-white" },
                              ] as const
                            ).map((opt) => {
                              const Icon = opt.icon;
                              const isSelected = entry.status === opt.key;
                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  onClick={() => updateEntry(entry.studentId, opt.key)}
                                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                                    isSelected
                                      ? opt.active
                                      : "text-slate-600 hover:bg-white"
                                  }`}
                                >
                                  <Icon className="h-3.5 w-3.5" />
                                  {opt.label}
                                </button>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-3.5 px-4">
                          <input
                            type="text"
                            value={entry.remarks}
                            onChange={(e) => updateRemarks(entry.studentId, e.target.value)}
                            placeholder="Optional note..."
                            className={inputCls}
                          />
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
            <Card className="p-4">
              <p className="text-xs text-slate-500">Attendance Rate</p>
              <p className="text-2xl font-bold text-violet-700 mt-1">{summary.percentage}%</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Total Logs</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">{summary.total}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Present</p>
              <p className="text-2xl font-bold text-emerald-600 mt-1">{summary.present}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Absent</p>
              <p className="text-2xl font-bold text-rose-600 mt-1">{summary.absent}</p>
            </Card>
            <Card className="p-4">
              <p className="text-xs text-slate-500">Leave</p>
              <p className="text-2xl font-bold text-amber-600 mt-1">{summary.leave}</p>
            </Card>
          </div>

          <Card className="p-4 flex flex-wrap items-end justify-between gap-4">
            <div className="flex flex-wrap gap-3">
              <div>
                <label className={labelCls}>Month</label>
                <input
                  type="month"
                  value={monthFilter}
                  onChange={(e) => setMonthFilter(e.target.value)}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Filter Batch</label>
                <select
                  value={historyBatch}
                  onChange={(e) => setHistoryBatch(e.target.value)}
                  className={inputCls}
                >
                  <option value="ALL">All Batches</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() =>
                  exportToExcel("attendance-report", "Attendance", exportCols, exportRows)
                }
                className={btnSecondaryCls}
              >
                <Download className="h-4 w-4" />
                Export Excel
              </button>
              <button
                onClick={() =>
                  exportToPdf(
                    "attendance-report",
                    `Attendance Report (${monthFilter})`,
                    `Overall Attendance: ${summary.percentage}% (${summary.present} Present / ${summary.total} Total)`,
                    exportCols,
                    exportRows
                  )
                }
                className={btnPrimaryCls}
              >
                <Download className="h-4 w-4" />
                Export PDF
              </button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Student</th>
                    <th className="py-3 px-4">Batch</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {records.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs">{r.dateKey}</td>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {r.student.fullName}{" "}
                        <span className="text-xs font-normal text-slate-400">
                          ({r.student.studentCode})
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">{r.batch.name}</td>
                      <td className="py-3 px-4">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-500">
                        {r.remarks || "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </AppShell>
  );
}
