"use client";

import React, { useEffect, useState } from "react";
import { Plus, Pin, Megaphone, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  ConfirmDialog,
  Modal,
  PageHeader,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { ANNOUNCEMENT_CATEGORIES, formatDate, formatEnumLabel } from "@/lib/utils";

interface AnnouncementItem {
  id: string;
  title: string;
  content: string;
  category: string;
  publishedAt: string;
  targetGroup: string;
  pinned: boolean;
  channels: string;
  targetBatch?: { id: string; name: string } | null;
  createdBy?: { name: string } | null;
}

interface BatchOpt {
  id: string;
  name: string;
}

export default function AnnouncementsPage() {
  const { toast } = useToast();
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [batches, setBatches] = useState<BatchOpt[]>([]);
  const [filterCat, setFilterCat] = useState("ALL");
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<AnnouncementItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: "",
    content: "",
    category: "GENERAL",
    targetGroup: "ALL",
    targetBatchId: "",
    pinned: false,
    channels: "PORTAL",
  });

  async function loadData() {
    const [aRes, bRes] = await Promise.all([
      fetch("/api/announcements"),
      fetch("/api/batches"),
    ]);
    if (aRes.ok) {
      const d = await aRes.json();
      setAnnouncements(d.announcements || []);
    }
    if (bRes.ok) {
      const bd = await bRes.json();
      setBatches(bd.batches || []);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/announcements", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      toast({ title: "Publish failed", description: data.error, type: "error" });
      return;
    }

    toast({ title: "Announcement Published" });
    setModalOpen(false);
    setForm({
      title: "",
      content: "",
      category: "GENERAL",
      targetGroup: "ALL",
      targetBatchId: "",
      pinned: false,
      channels: "PORTAL",
    });
    loadData();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/announcements/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Announcement removed" });
      setDeleteTarget(null);
      loadData();
    }
  }

  const visible =
    filterCat === "ALL"
      ? announcements
      : announcements.filter((a) => a.category === filterCat);

  return (
    <AppShell>
      <PageHeader
        title="Announcements & Communication"
        subtitle="Publish studio updates, holiday notices, cancellations & batch briefings across user groups."
        actions={
          <button onClick={() => setModalOpen(true)} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Publish Announcement
          </button>
        }
      />

      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setFilterCat("ALL")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
            filterCat === "ALL"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          All Categories
        </button>
        {ANNOUNCEMENT_CATEGORIES.map((c) => (
          <button
            key={c.value}
            onClick={() => setFilterCat(c.value)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              filterCat === c.value
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {visible.map((a) => (
          <Card
            key={a.id}
            className={`p-5 ${a.pinned ? "border-violet-300 bg-violet-50/30" : ""}`}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  {a.pinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded-full bg-violet-100 text-violet-700">
                      <Pin className="h-3 w-3" /> Pinned
                    </span>
                  )}
                  <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full">
                    {formatEnumLabel(a.category)}
                  </span>
                  <span className="text-xs text-slate-500">
                    Target:{" "}
                    {a.targetBatch ? a.targetBatch.name : formatEnumLabel(a.targetGroup)}
                  </span>
                  <span className="text-xs text-slate-400">
                    • {formatDate(a.publishedAt)}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Megaphone className="h-4 w-4 text-violet-600" />
                  {a.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{a.content}</p>
                <p className="text-[11px] text-slate-400 pt-1">
                  Channels: {a.channels} • Published by {a.createdBy?.name || "Studio Owner"}
                </p>
              </div>
              <button
                onClick={() => setDeleteTarget(a)}
                className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Remove Announcement"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </Card>
        ))}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Publish Announcement"
        subtitle="Optional WhatsApp/Email/SMS channels can be configured in Settings without blocking core portal publishing."
      >
        <form onSubmit={handlePublish} className="space-y-4">
          <div>
            <label className={labelCls}>Announcement Title *</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={inputCls}
              >
                {ANNOUNCEMENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Target Audience</label>
              <select
                value={form.targetGroup}
                onChange={(e) => setForm({ ...form, targetGroup: e.target.value })}
                className={inputCls}
              >
                <option value="ALL">All Studio Users</option>
                <option value="INSTRUCTORS">Instructors Only</option>
                <option value="STUDENTS_PARENTS">Students & Parents</option>
                <option value="SPECIFIC_BATCH">Specific Batch</option>
              </select>
            </div>

            {form.targetGroup === "SPECIFIC_BATCH" && (
              <div className="sm:col-span-2">
                <label className={labelCls}>Select Target Batch</label>
                <select
                  value={form.targetBatchId}
                  onChange={(e) => setForm({ ...form, targetBatchId: e.target.value })}
                  className={inputCls}
                >
                  <option value="">Choose batch...</option>
                  {batches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div>
            <label className={labelCls}>Message Content *</label>
            <textarea
              rows={4}
              required
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={form.pinned}
                onChange={(e) => setForm({ ...form, pinned: e.target.checked })}
                className="rounded border-slate-300 text-violet-600"
              />
              Pin to top of dashboard & portal
            </label>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Publishing..." : "Publish Now"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Announcement?"
        message={`Remove "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
      />
    </AppShell>
  );
}
