"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  UserCheck,
  BellRing,
  Trash2,
  Pencil,
  Phone,
  ArrowRight,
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
import { DANCE_STYLES, formatDate, toDateKey } from "@/lib/utils";

interface EnquiryItem {
  id: string;
  enquiryCode: string;
  studentName: string;
  parentName: string;
  contactNumber: string;
  email?: string | null;
  age: number;
  interestedStyle: string;
  preferredBatchId?: string | null;
  preferredBatch?: { id: string; name: string } | null;
  enquiryDate: string;
  followUpDate?: string | null;
  source: string;
  notes?: string | null;
  status: string;
  convertedStudent?: { id: string; studentCode: string; fullName: string } | null;
}

interface BatchOpt {
  id: string;
  name: string;
  danceStyle: string;
}

const STAGES = [
  { key: "NEW", label: "New" },
  { key: "CONTACTED", label: "Contacted" },
  { key: "TRIAL_SCHEDULED", label: "Trial Scheduled" },
  { key: "CONVERTED", label: "Converted" },
  { key: "NOT_INTERESTED", label: "Not Interested" },
] as const;

const EMPTY_ENQUIRY = {
  studentName: "",
  parentName: "",
  contactNumber: "",
  email: "",
  age: 11,
  interestedStyle: "Contemporary",
  preferredBatchId: "",
  followUpDate: toDateKey(new Date()),
  source: "Walk-in",
  notes: "",
  status: "NEW",
};

export default function EnquiriesPage() {
  const { toast } = useToast();
  const [enquiries, setEnquiries] = useState<EnquiryItem[]>([]);
  const [batches, setBatches] = useState<BatchOpt[]>([]);
  const [view, setView] = useState<"pipeline" | "table">("pipeline");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ENQUIRY);
  const [saving, setSaving] = useState(false);

  const [convertTarget, setConvertTarget] = useState<EnquiryItem | null>(null);
  const [convertBatchId, setConvertBatchId] = useState("");
  const [convertLevel, setConvertLevel] = useState("BEGINNER");
  const [converting, setConverting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<EnquiryItem | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set("search", search.trim());
    const [eRes, bRes] = await Promise.all([
      fetch(`/api/enquiries?${params.toString()}`),
      fetch("/api/batches?status=ACTIVE"),
    ]);
    if (eRes.ok) {
      const d = await eRes.json();
      setEnquiries(d.enquiries || []);
    }
    if (bRes.ok) {
      const b = await bRes.json();
      setBatches(b.batches || []);
    }
    setLoading(false);
  }, [search]);

  useEffect(() => {
    const t = setTimeout(loadData, 150);
    return () => clearTimeout(t);
  }, [loadData]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_ENQUIRY);
    setModalOpen(true);
  }

  function openEdit(e: EnquiryItem) {
    setEditingId(e.id);
    setForm({
      studentName: e.studentName,
      parentName: e.parentName,
      contactNumber: e.contactNumber,
      email: e.email || "",
      age: e.age,
      interestedStyle: e.interestedStyle,
      preferredBatchId: e.preferredBatchId || "",
      followUpDate: e.followUpDate ? toDateKey(e.followUpDate) : "",
      source: e.source,
      notes: e.notes || "",
      status: e.status,
    });
    setModalOpen(true);
  }

  async function handleSave(ev: React.FormEvent) {
    ev.preventDefault();
    setSaving(true);
    const url = editingId ? `/api/enquiries/${editingId}` : "/api/enquiries";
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

    toast({ title: editingId ? "Enquiry updated" : "Enquiry logged" });
    setModalOpen(false);
    loadData();
  }

  async function quickStatus(enq: EnquiryItem, status: string) {
    const res = await fetch(`/api/enquiries/${enq.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast({ title: "Pipeline stage updated" });
      loadData();
    }
  }

  async function handleConvert(e: React.FormEvent) {
    e.preventDefault();
    if (!convertTarget) return;
    setConverting(true);
    const res = await fetch(`/api/enquiries/${convertTarget.id}/convert`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        batchId: convertBatchId || null,
        level: convertLevel,
      }),
    });
    const data = await res.json();
    setConverting(false);

    if (!res.ok) {
      toast({ title: "Conversion failed", description: data.error, type: "error" });
      return;
    }

    toast({
      title: "Enquiry Converted to Student!",
      description: `${data.student.fullName} registered as ${data.student.studentCode}`,
    });
    setConvertTarget(null);
    loadData();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/enquiries/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Enquiry deleted" });
      setDeleteTarget(null);
      loadData();
    }
  }

  const todayKey = toDateKey(new Date());
  const dueFollowUps = enquiries.filter(
    (e) =>
      e.status !== "CONVERTED" &&
      e.status !== "NOT_INTERESTED" &&
      e.followUpDate &&
      toDateKey(e.followUpDate) <= todayKey
  );

  const convertedCount = enquiries.filter((e) => e.status === "CONVERTED").length;
  const conversionRate =
    enquiries.length > 0 ? Math.round((convertedCount / enquiries.length) * 100) : 0;

  return (
    <AppShell>
      <PageHeader
        title="Enquiry & Admission CRM"
        subtitle="Track leads from public website trials or walk-ins and convert them into student records in one click."
        actions={
          <button onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Add Enquiry
          </button>
        }
      />

      {/* Follow-up Reminders & Conversion Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <Card className="p-4">
          <p className="text-xs text-slate-500">Total Enquiries</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">{enquiries.length}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Converted Admissions</p>
          <p className="text-2xl font-bold text-emerald-600 mt-1">{convertedCount}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">Conversion Rate</p>
          <p className="text-2xl font-bold text-violet-700 mt-1">{conversionRate}%</p>
        </Card>
        <Card className="p-4 bg-amber-50/70 border-amber-200">
          <div className="flex items-center gap-2 text-amber-800">
            <BellRing className="h-4 w-4" />
            <p className="text-xs font-bold">Follow-Ups Due / Overdue</p>
          </div>
          <p className="text-2xl font-bold text-amber-900 mt-1">{dueFollowUps.length}</p>
        </Card>
      </div>

      {/* Controls */}
      <Card className="p-4 mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, parent, code, or dance style..."
            className={`${inputCls} pl-10`}
          />
        </div>
        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setView("pipeline")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              view === "pipeline" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Visual Pipeline
          </button>
          <button
            onClick={() => setView("table")}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
              view === "table" ? "bg-white text-slate-900 shadow-xs" : "text-slate-600"
            }`}
          >
            Table View
          </button>
        </div>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading enquiries...</div>
      ) : view === "pipeline" ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {STAGES.map((stage) => {
            const items = enquiries.filter((e) => e.status === stage.key);
            return (
              <div
                key={stage.key}
                className="rounded-2xl bg-slate-100/80 border border-slate-200/70 p-3 flex flex-col min-h-[340px]"
              >
                <div className="flex items-center justify-between px-1 mb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    {stage.label}
                  </span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                    {items.length}
                  </span>
                </div>

                <div className="space-y-3 flex-1">
                  {items.map((enq) => (
                    <Card key={enq.id} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-xs font-mono text-violet-700 font-semibold">
                            {enq.enquiryCode}
                          </p>
                          <p className="text-sm font-bold text-slate-900">
                            {enq.studentName} ({enq.age}y)
                          </p>
                        </div>
                        <button
                          onClick={() => openEdit(enq)}
                          className="p-1 text-slate-400 hover:text-blue-600 cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-slate-600">
                        {enq.interestedStyle} • {enq.source}
                      </p>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Phone className="h-3 w-3" /> {enq.parentName}: {enq.contactNumber}
                      </p>
                      {enq.followUpDate && (
                        <p className="text-[11px] font-medium text-amber-700">
                          Follow-up: {formatDate(enq.followUpDate)}
                        </p>
                      )}

                      {enq.convertedStudent ? (
                        <Link
                          href={`/students/${enq.convertedStudent.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline pt-1"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Student {enq.convertedStudent.studentCode}
                        </Link>
                      ) : (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-1.5">
                          <select
                            value={enq.status}
                            onChange={(e) => quickStatus(enq, e.target.value)}
                            className="text-[11px] rounded-lg border border-slate-200 px-2 py-1 bg-slate-50"
                          >
                            {STAGES.filter((s) => s.key !== "CONVERTED").map((s) => (
                              <option key={s.key} value={s.key}>
                                {s.label}
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => {
                              setConvertTarget(enq);
                              setConvertBatchId(enq.preferredBatchId || "");
                            }}
                            className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-semibold hover:bg-violet-700 cursor-pointer"
                          >
                            Convert
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Enquiry ID</th>
                  <th className="py-3 px-4">Student & Age</th>
                  <th className="py-3 px-4">Parent & Contact</th>
                  <th className="py-3 px-4">Style & Source</th>
                  <th className="py-3 px-4">Follow-Up</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {enquiries.map((e) => (
                  <tr key={e.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold">
                      {e.enquiryCode}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {e.studentName} ({e.age} yrs)
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <p className="font-medium text-slate-800">{e.parentName}</p>
                      <p>{e.contactNumber}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <p className="font-medium text-slate-900">{e.interestedStyle}</p>
                      <p className="text-slate-500">{e.source}</p>
                    </td>
                    <td className="py-3 px-4 text-xs">{formatDate(e.followUpDate)}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={e.status} />
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        {!e.convertedStudent && (
                          <button
                            onClick={() => {
                              setConvertTarget(e);
                              setConvertBatchId(e.preferredBatchId || "");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-violet-600 text-white text-xs font-semibold hover:bg-violet-700 cursor-pointer"
                          >
                            Convert
                          </button>
                        )}
                        <button
                          onClick={() => openEdit(e)}
                          className="p-2 rounded-lg text-slate-500 hover:text-blue-700 cursor-pointer"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => setDeleteTarget(e)}
                          className="p-2 rounded-lg text-slate-500 hover:text-rose-700 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Add / Edit Enquiry Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Enquiry" : "Log New Enquiry"}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Student Name *</label>
              <input
                required
                value={form.studentName}
                onChange={(e) => setForm({ ...form, studentName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Age</label>
              <input
                type="number"
                min={3}
                value={form.age}
                onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Parent / Guardian Name *</label>
              <input
                required
                value={form.parentName}
                onChange={(e) => setForm({ ...form, parentName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Contact Number *</label>
              <input
                required
                value={form.contactNumber}
                onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Email</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Interested Dance Style *</label>
              <select
                value={form.interestedStyle}
                onChange={(e) => setForm({ ...form, interestedStyle: e.target.value })}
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
              <label className={labelCls}>Preferred Batch</label>
              <select
                value={form.preferredBatchId}
                onChange={(e) => setForm({ ...form, preferredBatchId: e.target.value })}
                className={inputCls}
              >
                <option value="">Undecided</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Follow-Up Date</label>
              <input
                type="date"
                value={form.followUpDate}
                onChange={(e) => setForm({ ...form, followUpDate: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Enquiry Source</label>
              <select
                value={form.source}
                onChange={(e) => setForm({ ...form, source: e.target.value })}
                className={inputCls}
              >
                <option value="Website">Website</option>
                <option value="Free Trial Form">Free Trial Form</option>
                <option value="Walk-in">Walk-in</option>
                <option value="Instagram">Instagram</option>
                <option value="Referral">Referral</option>
                <option value="Phone Call">Phone Call</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputCls}
              >
                {STAGES.map((s) => (
                  <option key={s.key} value={s.key}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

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
              {saving ? "Saving..." : "Save Enquiry"}
            </button>
          </div>
        </form>
      </Modal>

      {/* 1-Click Convert to Student Modal */}
      <Modal
        open={Boolean(convertTarget)}
        onClose={() => setConvertTarget(null)}
        title="Convert Enquiry to Student Record"
        subtitle="All enquiry details will transfer automatically without re-typing."
        maxWidth="max-w-lg"
      >
        {convertTarget && (
          <form onSubmit={handleConvert} className="space-y-4">
            <div className="p-4 rounded-xl bg-violet-50 border border-violet-200 text-xs space-y-1 text-violet-950">
              <p className="font-bold text-sm">{convertTarget.studentName}</p>
              <p>
                Parent: {convertTarget.parentName} ({convertTarget.contactNumber})
              </p>
              <p>
                Age: {convertTarget.age} yrs • Style: {convertTarget.interestedStyle}
              </p>
            </div>

            <div>
              <label className={labelCls}>Assign Batch</label>
              <select
                value={convertBatchId}
                onChange={(e) => setConvertBatchId(e.target.value)}
                className={inputCls}
              >
                <option value="">Assign later</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name} ({b.danceStyle})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className={labelCls}>Initial Skill Level</label>
              <select
                value={convertLevel}
                onChange={(e) => setConvertLevel(e.target.value)}
                className={inputCls}
              >
                <option value="BEGINNER">Beginner</option>
                <option value="INTERMEDIATE">Intermediate</option>
                <option value="ADVANCED">Advanced</option>
              </select>
            </div>

            <div className="flex justify-end gap-2.5 pt-3">
              <button
                type="button"
                onClick={() => setConvertTarget(null)}
                className={btnSecondaryCls}
              >
                Cancel
              </button>
              <button type="submit" disabled={converting} className={btnPrimaryCls}>
                <UserCheck className="h-4 w-4" />
                {converting ? "Converting..." : "Confirm & Create Student"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Enquiry?"
        message={`Remove enquiry ${deleteTarget?.enquiryCode} (${deleteTarget?.studentName})?`}
        confirmLabel="Delete"
      />
    </AppShell>
  );
}
