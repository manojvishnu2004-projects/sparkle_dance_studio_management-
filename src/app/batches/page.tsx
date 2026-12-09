"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  ArrowLeftRight,
  Users,
  Clock,
  MapPin,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  ConfirmDialog,
  Modal,
  PageHeader,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { DANCE_STYLES, formatEnumLabel, formatTime12h } from "@/lib/utils";

interface BatchItem {
  id: string;
  batchCode: string;
  name: string;
  danceStyle: string;
  level: string;
  instructorId?: string | null;
  instructor?: { id: string; fullName: string } | null;
  classDays: string;
  startTime: string;
  endTime: string;
  room: string;
  maxCapacity: number;
  currentStudentCount: number;
  description?: string | null;
  status: string;
}

interface InstructorOpt {
  id: string;
  fullName: string;
}

interface StudentOpt {
  id: string;
  studentCode: string;
  fullName: string;
  batchId?: string | null;
  batch?: { name: string } | null;
}

const EMPTY_BATCH = {
  name: "",
  danceStyle: "Contemporary",
  level: "BEGINNER",
  instructorId: "",
  classDays: "Mon, Wed, Fri",
  startTime: "17:00",
  endTime: "18:00",
  room: "Studio A",
  maxCapacity: 20,
  description: "",
  status: "ACTIVE",
};

export default function BatchesPage() {
  const { toast } = useToast();
  const [batches, setBatches] = useState<BatchItem[]>([]);
  const [instructors, setInstructors] = useState<InstructorOpt[]>([]);
  const [students, setStudents] = useState<StudentOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_BATCH);
  const [saving, setSaving] = useState(false);

  const [transferOpen, setTransferOpen] = useState(false);
  const [transferStudentId, setTransferStudentId] = useState("");
  const [transferBatchId, setTransferBatchId] = useState("");
  const [transferring, setTransferring] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<BatchItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());

    const [bRes, iRes, sRes] = await Promise.all([
      fetch(`/api/batches?${params.toString()}`),
      fetch("/api/instructors"),
      fetch("/api/students?status=ACTIVE"),
    ]);

    if (bRes.ok) {
      const bData = await bRes.json();
      setBatches(bData.batches || []);
    }
    if (iRes.ok) {
      const iData = await iRes.json();
      setInstructors(iData.instructors || []);
    }
    if (sRes.ok) {
      const sData = await sRes.json();
      setStudents(sData.students || []);
    }
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadData, 150);
    return () => clearTimeout(t);
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_BATCH);
    setModalOpen(true);
  }

  function openEdit(b: BatchItem) {
    setEditingId(b.id);
    setForm({
      name: b.name,
      danceStyle: b.danceStyle,
      level: b.level,
      instructorId: b.instructorId || "",
      classDays: b.classDays,
      startTime: b.startTime,
      endTime: b.endTime,
      room: b.room,
      maxCapacity: b.maxCapacity,
      description: b.description || "",
      status: b.status,
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = editingId ? `/api/batches/${editingId}` : "/api/batches";
    const method = editingId ? "PATCH" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      toast({ title: "Save failed", description: data.error, type: "error" });
      return;
    }

    toast({
      title: editingId ? "Batch updated" : "Batch created",
      description: data.batch.name,
    });
    setModalOpen(false);
    loadData();
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    setTransferring(true);
    const res = await fetch("/api/batches/transfer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studentId: transferStudentId,
        targetBatchId: transferBatchId,
      }),
    });
    const data = await res.json();
    setTransferring(false);

    if (!res.ok) {
      toast({ title: "Transfer blocked", description: data.error, type: "error" });
      return;
    }

    toast({
      title: "Student assigned / transferred",
      description: `${data.student.fullName} moved to ${data.student.batch?.name}`,
    });
    setTransferOpen(false);
    loadData();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/batches/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Batch deleted" });
      setDeleteTarget(null);
      loadData();
    } else {
      const d = await res.json();
      toast({ title: "Delete failed", description: d.error, type: "error" });
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Batch Management"
        subtitle="Create dance batches, assign instructors, manage capacity & transfer students."
        actions={
          <>
            <button onClick={() => setTransferOpen(true)} className={btnSecondaryCls}>
              <ArrowLeftRight className="h-4 w-4" />
              Assign / Transfer Student
            </button>
            <button onClick={openCreate} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              Create Batch
            </button>
          </>
        }
      />

      <Card className="p-4 mb-6">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search batch name, code, dance style, or instructor..."
              className={`${inputCls} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${inputCls} sm:w-48`}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="PAUSED">Paused</option>
            <option value="COMPLETED">Completed</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading batches...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {batches.map((b) => {
            const pct = Math.min(
              100,
              Math.round((b.currentStudentCount / Math.max(1, b.maxCapacity)) * 100)
            );
            return (
              <Card key={b.id} className="p-5 flex flex-col justify-between hover:shadow-md transition-all">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-xs font-mono font-semibold text-violet-700">
                        {b.batchCode}
                      </span>
                      <Link
                        href={`/batches/${b.id}`}
                        className="block text-lg font-bold text-slate-900 hover:text-violet-700 mt-0.5"
                      >
                        {b.name}
                      </Link>
                      <p className="text-xs font-medium text-slate-500">
                        {b.danceStyle} • {formatEnumLabel(b.level)}
                      </p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>

                  {b.description && (
                    <p className="text-xs text-slate-600 mt-3 line-clamp-2">
                      {b.description}
                    </p>
                  )}

                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-violet-600" />
                      <span>
                        Instructor:{" "}
                        <strong className="text-slate-900">
                          {b.instructor?.fullName || "Unassigned"}
                        </strong>
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 text-blue-600" />
                      <span>
                        {b.classDays} • {formatTime12h(b.startTime)}–{formatTime12h(b.endTime)}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                      <span>{b.room}</span>
                    </p>
                  </div>

                  {/* Capacity Bar */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-500 font-medium">Enrollment</span>
                      <span className="font-bold text-slate-900">
                        {b.currentStudentCount} / {b.maxCapacity} students
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90
                            ? "bg-amber-500"
                            : "bg-gradient-to-r from-violet-600 to-blue-600"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-4 mt-5 border-t border-slate-100">
                  <Link
                    href={`/batches/${b.id}`}
                    className="text-xs font-semibold text-violet-700 hover:underline"
                  >
                    View Roster & Details →
                  </Link>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => openEdit(b)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                      title="Edit Batch"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(b)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                      title="Delete Batch"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Create / Edit Batch Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Batch" : "Create New Batch"}
        subtitle="Batch ID is automatically generated and student count is calculated dynamically."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Batch Name *</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={inputCls}
                placeholder="Contemporary Foundations"
              />
            </div>
            <div>
              <label className={labelCls}>Dance Style *</label>
              <select
                value={form.danceStyle}
                onChange={(e) => setForm({ ...form, danceStyle: e.target.value })}
                className={inputCls}
              >
                {DANCE_STYLES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Batch Level</label>
              <select
                value={form.level}
                onChange={(e) => setForm({ ...form, level: e.target.value })}
                className={inputCls}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
                <option value="ALL_LEVELS">All Levels</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Assigned Instructor</label>
              <select
                value={form.instructorId}
                onChange={(e) => setForm({ ...form, instructorId: e.target.value })}
                className={inputCls}
              >
                <option value="">Unassigned</option>
                {instructors.map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Class Days *</label>
              <input
                required
                value={form.classDays}
                onChange={(e) => setForm({ ...form, classDays: e.target.value })}
                className={inputCls}
                placeholder="Mon, Wed, Fri"
              />
            </div>
            <div>
              <label className={labelCls}>Studio Room</label>
              <input
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                className={inputCls}
                placeholder="Studio A"
              />
            </div>
            <div>
              <label className={labelCls}>Starting Time *</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Ending Time *</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Maximum Capacity</label>
              <input
                type="number"
                min={1}
                value={form.maxCapacity}
                onChange={(e) => setForm({ ...form, maxCapacity: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Batch Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputCls}
              >
                <option value="ACTIVE">Active</option>
                <option value="PAUSED">Paused</option>
                <option value="COMPLETED">Completed</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Batch Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : editingId ? "Save Batch" : "Create Batch"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Student Modal */}
      <Modal
        open={transferOpen}
        onClose={() => setTransferOpen(false)}
        title="Assign or Transfer Student"
        subtitle="Move a student to another batch. Capacity limits are checked automatically."
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <div>
            <label className={labelCls}>Select Student *</label>
            <select
              required
              value={transferStudentId}
              onChange={(e) => setTransferStudentId(e.target.value)}
              className={inputCls}
            >
              <option value="">Choose a student...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode}) — Current: {s.batch?.name || "Unassigned"}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Target Batch *</label>
            <select
              required
              value={transferBatchId}
              onChange={(e) => setTransferBatchId(e.target.value)}
              className={inputCls}
            >
              <option value="">Choose target batch...</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.currentStudentCount}/{b.maxCapacity})
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2.5 pt-3">
            <button type="button" onClick={() => setTransferOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={transferring} className={btnPrimaryCls}>
              {transferring ? "Transferring..." : "Confirm Assignment"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Batch?"
        message={`Delete ${deleteTarget?.name} (${deleteTarget?.batchCode})? Enrolled students will become unassigned.`}
        confirmLabel="Delete Batch"
      />
    </AppShell>
  );
}
