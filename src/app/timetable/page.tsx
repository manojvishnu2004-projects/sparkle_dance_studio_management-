"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  AlertTriangle,
  CalendarDays,
  Clock,
  MapPin,
  Ban,
  Pencil,
  Trash2,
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
import { DANCE_STYLES, formatTime12h, toDateKey } from "@/lib/utils";

interface SessionItem {
  id: string;
  title: string;
  batchId?: string | null;
  instructorId?: string | null;
  danceStyle: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  room: string;
  isHoliday: boolean;
  status: string;
  cancellationReason?: string | null;
  notes?: string | null;
  hasConflict?: boolean;
  batch?: { id: string; name: string; batchCode: string } | null;
  instructor?: { id: string; fullName: string } | null;
}

interface BatchOpt {
  id: string;
  name: string;
  danceStyle: string;
  instructorId?: string | null;
}

interface InstructorOpt {
  id: string;
  fullName: string;
}

const EMPTY_SESSION = {
  title: "",
  batchId: "",
  instructorId: "",
  danceStyle: "Contemporary",
  dateKey: toDateKey(new Date()),
  startTime: "17:00",
  endTime: "18:00",
  room: "Studio A",
  isHoliday: false,
  status: "SCHEDULED",
  cancellationReason: "",
  notes: "",
};

export default function TimetablePage() {
  const { toast } = useToast();
  const [viewMode, setViewMode] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [anchorDate, setAnchorDate] = useState(toDateKey(new Date()));
  const [filterInstructor, setFilterInstructor] = useState("ALL");
  const [filterBatch, setFilterBatch] = useState("ALL");
  const [filterStyle, setFilterStyle] = useState("ALL");

  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [batches, setBatches] = useState<BatchOpt[]>([]);
  const [instructors, setInstructors] = useState<InstructorOpt[]>([]);
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_SESSION);
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<SessionItem | null>(null);

  useEffect(() => {
    Promise.all([
      fetch("/api/batches").then((r) => r.json()),
      fetch("/api/instructors").then((r) => r.json()),
    ]).then(([bData, iData]) => {
      setBatches(bData.batches || []);
      setInstructors(iData.instructors || []);
    });
  }, []);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterInstructor !== "ALL") params.set("instructorId", filterInstructor);
    if (filterBatch !== "ALL") params.set("batchId", filterBatch);
    if (filterStyle !== "ALL") params.set("danceStyle", filterStyle);

    const res = await fetch(`/api/timetable?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setSessions(data.sessions || []);
    }
    setLoading(false);
  }, [filterInstructor, filterBatch, filterStyle]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadSessions();
    }, 0);
    return () => clearTimeout(t);
  }, [loadSessions]);

  function openCreate(isHoliday = false) {
    setEditingId(null);
    setConflictError(null);
    setForm({
      ...EMPTY_SESSION,
      dateKey: anchorDate,
      isHoliday,
      status: isHoliday ? "HOLIDAY" : "SCHEDULED",
      title: isHoliday ? "Studio Holiday" : "",
      room: isHoliday ? "All Studios" : "Studio A",
      danceStyle: isHoliday ? "All Styles" : "Contemporary",
    });
    setModalOpen(true);
  }

  function openEdit(s: SessionItem) {
    setEditingId(s.id);
    setConflictError(null);
    setForm({
      title: s.title,
      batchId: s.batchId || "",
      instructorId: s.instructorId || "",
      danceStyle: s.danceStyle,
      dateKey: s.dateKey,
      startTime: s.startTime,
      endTime: s.endTime,
      room: s.room,
      isHoliday: s.isHoliday,
      status: s.status,
      cancellationReason: s.cancellationReason || "",
      notes: s.notes || "",
    });
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setConflictError(null);

    const url = editingId ? `/api/timetable/${editingId}` : "/api/timetable";
    const method = editingId ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      setConflictError(data.error);
      toast({ title: "Schedule conflict / error", description: data.error, type: "error" });
      return;
    }

    toast({ title: editingId ? "Class updated" : "Class scheduled" });
    setModalOpen(false);
    loadSessions();
  }

  async function quickCancel(s: SessionItem) {
    const res = await fetch(`/api/timetable/${s.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "CANCELLED",
        cancellationReason: "Cancelled by studio owner",
      }),
    });
    if (res.ok) {
      toast({ title: "Class marked as cancelled" });
      loadSessions();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/timetable/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Session removed" });
      setDeleteTarget(null);
      loadSessions();
    }
  }

  // Filter sessions according to Daily / Weekly / Monthly view
  const anchor = new Date(`${anchorDate}T12:00:00`);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(anchor);
    const diff = i - anchor.getDay();
    d.setDate(anchor.getDate() + diff);
    return toDateKey(d);
  });

  const visibleSessions = sessions.filter((s) => {
    if (viewMode === "daily") return s.dateKey === anchorDate;
    if (viewMode === "weekly") return weekDays.includes(s.dateKey);
    return s.dateKey.startsWith(anchorDate.slice(0, 7));
  });

  return (
    <AppShell>
      <PageHeader
        title="Timetable & Class Management"
        subtitle="Daily, weekly & monthly schedules with automatic instructor and batch conflict prevention."
        actions={
          <>
            <button onClick={() => openCreate(true)} className={btnSecondaryCls}>
              + Mark Holiday
            </button>
            <button onClick={() => openCreate(false)} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              Schedule Class
            </button>
          </>
        }
      />

      <Card className="p-4 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-xl bg-slate-100 p-1">
            {(["daily", "weekly", "monthly"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setViewMode(m)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize cursor-pointer transition-colors ${
                  viewMode === m ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
                }`}
              >
                {m} View
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <input
              type="date"
              value={anchorDate}
              onChange={(e) => setAnchorDate(e.target.value)}
              className={`${inputCls} w-auto`}
            />
            <select
              value={filterInstructor}
              onChange={(e) => setFilterInstructor(e.target.value)}
              className={`${inputCls} w-auto`}
            >
              <option value="ALL">All Instructors</option>
              {instructors.map((i) => (
                <option key={i.id} value={i.id}>
                  {i.fullName}
                </option>
              ))}
            </select>
            <select
              value={filterBatch}
              onChange={(e) => setFilterBatch(e.target.value)}
              className={`${inputCls} w-auto`}
            >
              <option value="ALL">All Batches</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <select
              value={filterStyle}
              onChange={(e) => setFilterStyle(e.target.value)}
              className={`${inputCls} w-auto`}
            >
              <option value="ALL">All Dance Styles</option>
              {DANCE_STYLES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading timetable...</div>
      ) : viewMode === "weekly" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-7 gap-3">
          {weekDays.map((dk) => {
            const daySessions = visibleSessions.filter((s) => s.dateKey === dk);
            const dt = new Date(`${dk}T12:00:00`);
            const isToday = dk === toDateKey(new Date());
            return (
              <Card
                key={dk}
                className={`p-3.5 min-h-[220px] flex flex-col ${
                  isToday ? "ring-2 ring-violet-500/40 border-violet-300" : ""
                }`}
              >
                <div className="pb-2.5 mb-2.5 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold uppercase text-slate-500">
                      {dt.toLocaleDateString("en-US", { weekday: "short" })}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{dk.slice(5)}</p>
                  </div>
                  {isToday && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                      TODAY
                    </span>
                  )}
                </div>

                <div className="space-y-2.5 flex-1">
                  {daySessions.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">No classes</p>
                  ) : (
                    daySessions.map((s) => (
                      <div
                        key={s.id}
                        className={`p-2.5 rounded-xl border text-xs ${
                          s.isHoliday
                            ? "bg-sky-50 border-sky-200"
                            : s.status === "CANCELLED"
                              ? "bg-rose-50 border-rose-200 opacity-80"
                              : s.hasConflict
                                ? "bg-amber-50 border-amber-300"
                                : "bg-slate-50 border-slate-200/80"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <span className="font-bold text-slate-900 leading-snug">
                            {s.title}
                          </span>
                          <StatusBadge status={s.status} />
                        </div>
                        <p className="text-[11px] text-slate-600 mt-1">
                          {formatTime12h(s.startTime)}–{formatTime12h(s.endTime)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {s.room} • {s.instructor?.fullName || "Studio"}
                        </p>
                        {s.cancellationReason && (
                          <p className="text-[10px] text-rose-700 mt-1 font-medium">
                            Note: {s.cancellationReason}
                          </p>
                        )}
                        <div className="flex items-center gap-1 mt-2 pt-1.5 border-t border-slate-200/60">
                          <button
                            onClick={() => openEdit(s)}
                            className="p-1 text-slate-500 hover:text-blue-700 cursor-pointer"
                            title="Edit / Reschedule"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {s.status === "SCHEDULED" && (
                            <button
                              onClick={() => quickCancel(s)}
                              className="p-1 text-slate-500 hover:text-rose-700 cursor-pointer"
                              title="Cancel Class"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            onClick={() => setDeleteTarget(s)}
                            className="p-1 text-slate-500 hover:text-rose-700 ml-auto cursor-pointer"
                            title="Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleSessions.length === 0 ? (
            <Card className="p-12 text-center text-slate-400">
              No sessions found for this {viewMode} period.
            </Card>
          ) : (
            visibleSessions.map((s) => (
              <Card
                key={s.id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                  s.isHoliday
                    ? "bg-sky-50/70 border-sky-200"
                    : s.status === "CANCELLED"
                      ? "bg-rose-50/60 border-rose-200"
                      : ""
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-violet-700">
                      <CalendarDays className="h-3.5 w-3.5" />
                      {s.dateKey}
                    </span>
                    <StatusBadge status={s.status} />
                    {s.hasConflict && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <AlertTriangle className="h-3.5 w-3.5" /> Conflict
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{s.title}</h3>
                  <div className="flex flex-wrap gap-4 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatTime12h(s.startTime)} – {formatTime12h(s.endTime)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {s.room}
                    </span>
                    <span>Instructor: {s.instructor?.fullName || "All Studio"}</span>
                    {s.batch && <span>Batch: {s.batch.name}</span>}
                  </div>
                  {s.cancellationReason && (
                    <p className="text-xs text-rose-700 font-medium">
                      Cancellation reason: {s.cancellationReason}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={() => openEdit(s)} className={btnSecondaryCls}>
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    onClick={() => setDeleteTarget(s)}
                    className={`${btnSecondaryCls} text-rose-600`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={
          editingId
            ? "Edit / Reschedule Session"
            : form.isHoliday
              ? "Mark Studio Holiday"
              : "Schedule New Class"
        }
        subtitle="System automatically prevents overlapping classes for the same instructor or batch."
      >
        <form onSubmit={handleSave} className="space-y-4">
          {conflictError && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{conflictError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Session Title *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputCls}
                placeholder="Contemporary Foundations"
              />
            </div>

            <div>
              <label className={labelCls}>Date *</label>
              <input
                type="date"
                required
                value={form.dateKey}
                onChange={(e) => setForm({ ...form, dateKey: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Studio Room</label>
              <input
                value={form.room}
                onChange={(e) => setForm({ ...form, room: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>Start Time *</label>
              <input
                type="time"
                required
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className={inputCls}
              />
            </div>

            <div>
              <label className={labelCls}>End Time *</label>
              <input
                type="time"
                required
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className={inputCls}
              />
            </div>

            {!form.isHoliday && (
              <>
                <div>
                  <label className={labelCls}>Batch</label>
                  <select
                    value={form.batchId}
                    onChange={(e) => {
                      const b = batches.find((x) => x.id === e.target.value);
                      setForm({
                        ...form,
                        batchId: e.target.value,
                        danceStyle: b?.danceStyle || form.danceStyle,
                        instructorId: b?.instructorId || form.instructorId,
                        title: form.title || b?.name || "",
                      });
                    }}
                    className={inputCls}
                  >
                    <option value="">Open / Workshop</option>
                    {batches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelCls}>Instructor</label>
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
                  <label className={labelCls}>Dance Style</label>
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
                  <label className={labelCls}>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className={inputCls}
                  >
                    <option value="SCHEDULED">Scheduled</option>
                    <option value="COMPLETED">Completed</option>
                    <option value="CANCELLED">Cancelled</option>
                    <option value="HOLIDAY">Holiday</option>
                  </select>
                </div>
              </>
            )}
          </div>

          {form.status === "CANCELLED" && (
            <div>
              <label className={labelCls}>Cancellation Reason</label>
              <input
                value={form.cancellationReason}
                onChange={(e) => setForm({ ...form, cancellationReason: e.target.value })}
                className={inputCls}
                placeholder="Reason for class cancellation..."
              />
            </div>
          )}

          <div>
            <label className={labelCls}>Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Checking & Saving..." : "Save Schedule"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Class Session?"
        message={`Remove "${deleteTarget?.title}" on ${deleteTarget?.dateKey}?`}
        confirmLabel="Remove"
      />
    </AppShell>
  );
}
