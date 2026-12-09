"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Eye,
  Pencil,
  Trash2,
  Download,
  Archive,
  RefreshCw,
} from "lucide-react";
import {
  Avatar,
  Card,
  ConfirmDialog,
  PageHeader,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { DANCE_STYLES, formatDate, formatEnumLabel } from "@/lib/utils";
import { exportToExcel, exportToPdf } from "@/lib/export";

export interface StudentRow {
  id: string;
  studentCode: string;
  fullName: string;
  photoUrl?: string | null;
  dateOfBirth: string;
  age: number;
  gender: string;
  parentName: string;
  parentContact: string;
  email?: string | null;
  admissionDate: string;
  danceStyle: string;
  level: string;
  status: string;
  isDemo: boolean;
  batch?: { id: string; batchCode: string; name: string } | null;
  instructor?: { id: string; fullName: string } | null;
}

interface BatchOption {
  id: string;
  name: string;
  batchCode: string;
}

export function StudentDirectoryView({
  title,
  subtitle,
  fixedStatus,
}: {
  title: string;
  subtitle: string;
  fixedStatus?: "ACTIVE" | "INACTIVE" | "ARCHIVED";
}) {
  const { toast } = useToast();
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [batches, setBatches] = useState<BatchOption[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>(fixedStatus || "ALL");
  const [batchFilter, setBatchFilter] = useState("ALL");
  const [styleFilter, setStyleFilter] = useState("ALL");
  const [demoFilter, setDemoFilter] = useState("all");
  const [sort, setSort] = useState("newest");

  const [deleteTarget, setDeleteTarget] = useState<StudentRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fetchStudents = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    params.set("status", fixedStatus || statusFilter);
    if (batchFilter !== "ALL") params.set("batchId", batchFilter);
    if (styleFilter !== "ALL") params.set("danceStyle", styleFilter);
    if (demoFilter !== "all") params.set("demo", demoFilter);
    if (search.trim()) params.set("search", search.trim());
    params.set("sort", sort);

    const res = await fetch(`/api/students?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setStudents(data.students || []);
    }
    setLoading(false);
  }, [fixedStatus, statusFilter, batchFilter, styleFilter, demoFilter, search, sort]);

  useEffect(() => {
    fetch("/api/batches")
      .then((r) => (r.ok ? r.json() : { batches: [] }))
      .then((d) => setBatches(d.batches || []));
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchStudents, 180);
    return () => clearTimeout(timer);
  }, [fetchStudents]);

  async function handleStatusChange(stu: StudentRow, nextStatus: string) {
    const res = await fetch(`/api/students/${stu.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      toast({
        title: "Status updated",
        description: `${stu.fullName} marked as ${formatEnumLabel(nextStatus)}`,
      });
      fetchStudents();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    const res = await fetch(`/api/students/${deleteTarget.id}`, {
      method: "DELETE",
    });
    setDeleting(false);
    if (res.ok) {
      toast({ title: "Student deleted", description: deleteTarget.fullName });
      setDeleteTarget(null);
      fetchStudents();
    } else {
      const d = await res.json();
      toast({ title: "Delete failed", description: d.error, type: "error" });
    }
  }

  const exportCols = [
    { header: "Student ID", key: "studentCode" },
    { header: "Full Name", key: "fullName" },
    { header: "Age", key: "age" },
    { header: "Dance Style", key: "danceStyle" },
    { header: "Batch", key: "batchName" },
    { header: "Instructor", key: "instructorName" },
    { header: "Level", key: "level" },
    { header: "Status", key: "status" },
    { header: "Parent", key: "parentName" },
    { header: "Contact", key: "parentContact" },
  ];

  const exportRows = students.map((s) => ({
    ...s,
    batchName: s.batch?.name || "Unassigned",
    instructorName: s.instructor?.fullName || "Unassigned",
  }));

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={subtitle}
        actions={
          <>
            <button
              type="button"
              onClick={() =>
                exportToExcel("danceflow-students", "Students", exportCols, exportRows)
              }
              className={btnSecondaryCls}
            >
              <Download className="h-4 w-4" />
              Excel
            </button>
            <button
              type="button"
              onClick={() =>
                exportToPdf(
                  "danceflow-students",
                  title,
                  `Total Records: ${students.length}`,
                  exportCols,
                  exportRows
                )
              }
              className={btnSecondaryCls}
            >
              <Download className="h-4 w-4" />
              PDF
            </button>
            <Link href="/students/new" className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              Add New Student
            </Link>
          </>
        }
      />

      {/* Sub-navigation pills */}
      <div className="flex flex-wrap gap-2 mb-5">
        {[
          { label: "Overview", href: "/students" },
          { label: "All Students", href: "/students/all" },
          { label: "Active", href: "/students/active" },
          { label: "Inactive", href: "/students/inactive" },
          { label: "Archived", href: "/students/archived" },
        ].map((tab) => {
          const isCurrent =
            (tab.href === "/students/all" && !fixedStatus) ||
            (tab.href === "/students/active" && fixedStatus === "ACTIVE") ||
            (tab.href === "/students/inactive" && fixedStatus === "INACTIVE") ||
            (tab.href === "/students/archived" && fixedStatus === "ARCHIVED");
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                isCurrent
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Filters Bar */}
      <Card className="p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, ID, batch, age, status..."
              className={`${inputCls} pl-10`}
            />
          </div>

          {!fixedStatus && (
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className={inputCls}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          )}

          <select
            value={batchFilter}
            onChange={(e) => setBatchFilter(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">All Batches</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={styleFilter}
            onChange={(e) => setStyleFilter(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">All Dance Styles</option>
            {DANCE_STYLES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex gap-2">
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className={inputCls}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest Admission</option>
              <option value="name_asc">Name (A-Z)</option>
              <option value="name_desc">Name (Z-A)</option>
            </select>
            <select
              value={demoFilter}
              onChange={(e) => setDemoFilter(e.target.value)}
              className={inputCls}
              title="Filter Demo vs Real Records"
            >
              <option value="all">All Records</option>
              <option value="real">Studio Only</option>
              <option value="demo">Demo Only</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Students Table */}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3.5 px-4">Student</th>
                <th className="py-3.5 px-4">ID & Age</th>
                <th className="py-3.5 px-4">Dance Style & Batch</th>
                <th className="py-3.5 px-4">Parent / Contact</th>
                <th className="py-3.5 px-4">Level & Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Loading student records...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    No students match the current search or filters.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <Avatar name={s.fullName} src={s.photoUrl} size="md" />
                        <div>
                          <Link
                            href={`/students/${s.id}`}
                            className="font-semibold text-slate-900 hover:text-violet-700"
                          >
                            {s.fullName}
                          </Link>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="text-xs text-slate-500">
                              Admitted {formatDate(s.admissionDate)}
                            </span>
                            {s.isDemo && (
                              <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-500">
                                DEMO
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-mono text-xs font-semibold text-slate-800">
                        {s.studentCode}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {s.age} yrs • {s.gender}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">{s.danceStyle}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {s.batch?.name || "Unassigned"} • {s.instructor?.fullName || "—"}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-800 font-medium">{s.parentName}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{s.parentContact}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex flex-col items-start gap-1">
                        <StatusBadge status={s.status} />
                        <span className="text-[11px] text-slate-500 font-medium">
                          {formatEnumLabel(s.level)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center justify-end gap-1">
                        <Link
                          href={`/students/${s.id}`}
                          className="p-2 rounded-lg text-slate-500 hover:text-violet-700 hover:bg-violet-50 transition-colors"
                          title="View Profile"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                          href={`/students/${s.id}/edit`}
                          className="p-2 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 transition-colors"
                          title="Edit Student"
                        >
                          <Pencil className="h-4 w-4" />
                        </Link>
                        {s.status !== "ARCHIVED" ? (
                          <button
                            onClick={() => handleStatusChange(s, "ARCHIVED")}
                            className="p-2 rounded-lg text-slate-500 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                            title="Archive Student"
                          >
                            <Archive className="h-4 w-4" />
                          </button>
                        ) : (
                          <button
                            onClick={() => handleStatusChange(s, "ACTIVE")}
                            className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 transition-colors cursor-pointer"
                            title="Restore to Active"
                          >
                            <RefreshCw className="h-4 w-4" />
                          </button>
                        )}
                        <button
                          onClick={() => setDeleteTarget(s)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Delete Student"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete Student Record?"
        message={`Are you sure you want to permanently delete ${deleteTarget?.fullName} (${deleteTarget?.studentCode})? Attendance, progress, and event links will also be removed. Consider archiving instead if you wish to keep historical records.`}
        confirmLabel="Delete Permanently"
      />
    </div>
  );
}
