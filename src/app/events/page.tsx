"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Trophy,
  Calendar,
  MapPin,
  Users,
  Upload,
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
import { EVENT_CATEGORIES, formatDate, formatEnumLabel, toDateKey } from "@/lib/utils";

interface EventItem {
  id: string;
  title: string;
  category: string;
  eventDate: string;
  startTime?: string | null;
  endTime?: string | null;
  venue: string;
  description: string;
  scheduleDetails?: string | null;
  results?: string | null;
  achievements?: string | null;
  coverImageUrl?: string | null;
  status: string;
  isPublic: boolean;
  participants: { student: { id: string; fullName: string } }[];
  instructors: { instructor: { id: string; fullName: string } }[];
}

const EMPTY_EVENT = {
  title: "",
  category: "COMPETITION",
  eventDate: toDateKey(new Date()),
  startTime: "17:00",
  endTime: "20:00",
  venue: "",
  description: "",
  scheduleDetails: "",
  results: "",
  achievements: "",
  coverImageUrl: "",
  status: "UPCOMING",
  isPublic: true,
};

export default function EventsPage() {
  const { toast } = useToast();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [filterCategory, setFilterCategory] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_EVENT);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<EventItem | null>(null);

  async function loadEvents() {
    setLoading(true);
    const res = await fetch("/api/events");
    if (res.ok) {
      const d = await res.json();
      setEvents(d.events || []);
    }
    setLoading(false);
  }

  useEffect(() => {
    const t = setTimeout(() => {
      void loadEvents();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_EVENT);
    setModalOpen(true);
  }

  function openEdit(ev: EventItem) {
    setEditingId(ev.id);
    setForm({
      title: ev.title,
      category: ev.category,
      eventDate: toDateKey(ev.eventDate),
      startTime: ev.startTime || "",
      endTime: ev.endTime || "",
      venue: ev.venue,
      description: ev.description,
      scheduleDetails: ev.scheduleDetails || "",
      results: ev.results || "",
      achievements: ev.achievements || "",
      coverImageUrl: ev.coverImageUrl || "",
      status: ev.status,
      isPublic: ev.isPublic,
    });
    setModalOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "events");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setForm((prev) => ({ ...prev, coverImageUrl: data.fileUrl }));
      toast({ title: "Event image attached" });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = editingId ? `/api/events/${editingId}` : "/api/events";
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

    toast({ title: editingId ? "Event updated" : "Event created" });
    setModalOpen(false);
    loadEvents();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/events/${deleteTarget.id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Event deleted" });
      setDeleteTarget(null);
      loadEvents();
    }
  }

  const filtered =
    filterCategory === "ALL"
      ? events
      : events.filter((e) => e.category === filterCategory);

  return (
    <AppShell>
      <PageHeader
        title="Events & Competitions"
        subtitle="Manage competitions, annual functions, workshops, performances, participants & awards."
        actions={
          <button onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        }
      />

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilterCategory("ALL")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
            filterCategory === "ALL"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          All Categories
        </button>
        {EVENT_CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => setFilterCategory(c.value)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              filterCategory === c.value
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading events...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((ev) => (
            <Card key={ev.id} className="overflow-hidden flex flex-col">
              {ev.coverImageUrl && (
                <div className="h-44 w-full bg-slate-100 overflow-hidden">
                  <img
                    src={ev.coverImageUrl}
                    alt={ev.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-violet-700">
                      {formatEnumLabel(ev.category)}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <Link
                    href={`/events/${ev.id}`}
                    className="block text-lg font-bold text-slate-900 hover:text-violet-700 mt-1"
                  >
                    {ev.title}
                  </Link>
                  <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                    {ev.description}
                  </p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-blue-600" />
                      {formatDate(ev.eventDate)}
                      {ev.startTime ? ` • ${ev.startTime}–${ev.endTime || ""}` : ""}
                    </p>
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-rose-500" />
                      {ev.venue}
                    </p>
                    <p className="flex items-center gap-2">
                      <Users className="h-3.5 w-3.5 text-emerald-600" />
                      {ev.participants.length} Participants • {ev.instructors.length} Coordinators
                    </p>
                  </div>

                  {ev.achievements && (
                    <div className="mt-3 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-amber-600 shrink-0" />
                      <span>{ev.achievements}</span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 mt-5 border-t border-slate-100">
                  <Link
                    href={`/events/${ev.id}`}
                    className="text-xs font-semibold text-violet-700 hover:underline"
                  >
                    Manage Participants & Results →
                  </Link>
                  <div className="flex gap-1">
                    <button
                      onClick={() => openEdit(ev)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget(ev)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Event" : "Create Event / Competition"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Event Name *</label>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Category *</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputCls}
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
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
                <option value="UPCOMING">Upcoming</option>
                <option value="ONGOING">Ongoing</option>
                <option value="COMPLETED">Completed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Event Date *</label>
              <input
                type="date"
                required
                value={form.eventDate}
                onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Venue *</label>
              <input
                required
                value={form.venue}
                onChange={(e) => setForm({ ...form, venue: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Start Time</label>
              <input
                type="time"
                value={form.startTime}
                onChange={(e) => setForm({ ...form, startTime: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>End Time</label>
              <input
                type="time"
                value={form.endTime}
                onChange={(e) => setForm({ ...form, endTime: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Description *</label>
            <textarea
              rows={2}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Schedule Details</label>
              <input
                value={form.scheduleDetails}
                onChange={(e) => setForm({ ...form, scheduleDetails: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Achievements / Results</label>
              <input
                value={form.achievements}
                onChange={(e) => setForm({ ...form, achievements: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <label className={`${btnSecondaryCls} py-1.5 px-3 text-xs`}>
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Attach Event Cover Image"}
              <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.isPublic}
                onChange={(e) => setForm({ ...form, isPublic: e.target.checked })}
                className="rounded border-slate-300 text-violet-600"
              />
              Show on Public Website
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : "Save Event"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Event?"
        message={`Delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </AppShell>
  );
}
