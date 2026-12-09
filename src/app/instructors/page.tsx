"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Eye,
  Pencil,
  Trash2,
  Upload,
  Award,
  Clock,
  Users,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Avatar,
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
import { toDateKey } from "@/lib/utils";

interface InstructorItem {
  id: string;
  instructorCode: string;
  fullName: string;
  photoUrl?: string | null;
  phone: string;
  email: string;
  specialization: string;
  experienceYears: number;
  qualifications?: string | null;
  certificates?: string | null;
  joiningDate: string;
  availableDays: string;
  workingSchedule?: string | null;
  bio?: string | null;
  status: string;
  batches: {
    id: string;
    batchCode: string;
    name: string;
    _count: { students: number };
  }[];
  _count: { students: number; progressRecords: number; classSessions: number };
}

const EMPTY_FORM = {
  fullName: "",
  photoUrl: "",
  phone: "",
  email: "",
  specialization: "",
  experienceYears: 3,
  qualifications: "",
  certificates: "",
  joiningDate: toDateKey(new Date()),
  availableDays: "Mon,Tue,Wed,Thu,Fri",
  workingSchedule: "4:00 PM - 8:30 PM",
  bio: "",
  status: "ACTIVE",
};

export default function InstructorsPage() {
  const { toast } = useToast();
  const [instructors, setInstructors] = useState<InstructorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<InstructorItem | null>(null);

  const loadInstructors = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (statusFilter !== "ALL") params.set("status", statusFilter);
    if (search.trim()) params.set("search", search.trim());
    const res = await fetch(`/api/instructors?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setInstructors(data.instructors || []);
    }
    setLoading(false);
  }, [search, statusFilter]);

  useEffect(() => {
    const t = setTimeout(loadInstructors, 150);
    return () => clearTimeout(t);
  }, [loadInstructors]);

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  }

  function openEdit(inst: InstructorItem) {
    setEditingId(inst.id);
    setForm({
      fullName: inst.fullName,
      photoUrl: inst.photoUrl || "",
      phone: inst.phone,
      email: inst.email,
      specialization: inst.specialization,
      experienceYears: inst.experienceYears,
      qualifications: inst.qualifications || "",
      certificates: inst.certificates || "",
      joiningDate: toDateKey(inst.joiningDate),
      availableDays: inst.availableDays,
      workingSchedule: inst.workingSchedule || "",
      bio: inst.bio || "",
      status: inst.status,
    });
    setModalOpen(true);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "instructors");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setForm((prev) => ({ ...prev, photoUrl: data.fileUrl }));
      toast({ title: "Photo uploaded" });
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url = editingId ? `/api/instructors/${editingId}` : "/api/instructors";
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
      title: editingId ? "Instructor updated" : "Instructor added",
      description: data.instructor.fullName,
    });
    setModalOpen(false);
    loadInstructors();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/instructors/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Instructor deleted" });
      setDeleteTarget(null);
      loadInstructors();
    } else {
      const d = await res.json();
      toast({ title: "Delete failed", description: d.error, type: "error" });
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Instructor Management"
        subtitle="Manage faculty profiles, dance specializations, schedules, batch assignments & performance."
        actions={
          <button onClick={openCreate} className={btnPrimaryCls}>
            <Plus className="h-4 w-4" />
            Add Instructor
          </button>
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
              placeholder="Search by instructor name, ID, specialization, or email..."
              className={`${inputCls} pl-10`}
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={`${inputCls} sm:w-48`}
          >
            <option value="ALL">All Statuses</option>
            <option value="ACTIVE">Active Faculty</option>
            <option value="INACTIVE">Inactive / Leave</option>
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading instructors...</div>
      ) : instructors.length === 0 ? (
        <Card className="p-12 text-center text-slate-400">
          No instructors match your filters.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {instructors.map((inst) => (
            <Card key={inst.id} className="p-5 flex flex-col justify-between hover:shadow-md transition-all">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5">
                    <Avatar name={inst.fullName} src={inst.photoUrl} size="lg" />
                    <div>
                      <Link
                        href={`/instructors/${inst.id}`}
                        className="text-base font-bold text-slate-900 hover:text-violet-700"
                      >
                        {inst.fullName}
                      </Link>
                      <p className="text-xs font-mono text-slate-500">
                        {inst.instructorCode}
                      </p>
                      <p className="text-xs font-semibold text-violet-700 mt-0.5">
                        {inst.specialization}
                      </p>
                    </div>
                  </div>
                  <StatusBadge status={inst.status} />
                </div>

                <div className="mt-4 space-y-2 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Award className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                    <span>
                      {inst.experienceYears} yrs experience • {inst.qualifications || "Certified Faculty"}
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-blue-500 shrink-0" />
                    <span>
                      {inst.availableDays} ({inst.workingSchedule || "Flexible"})
                    </span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>
                      {inst.batches.length} Batches • {inst._count.students} Active Students
                    </span>
                  </p>
                </div>

                {inst.batches.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {inst.batches.map((b) => (
                      <Link
                        key={b.id}
                        href={`/batches/${b.id}`}
                        className="text-[11px] font-medium px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-violet-50 hover:text-violet-700"
                      >
                        {b.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 mt-5 border-t border-slate-100">
                <Link
                  href={`/instructors/${inst.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-violet-700 hover:underline"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Profile & Metrics
                </Link>
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEdit(inst)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-700 cursor-pointer"
                    title="Edit Instructor"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(inst)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-700 cursor-pointer"
                    title="Delete Instructor"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit Instructor" : "Add New Instructor"}
        subtitle="Instructor ID is automatically generated upon creation."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
            <Avatar name={form.fullName || "IN"} src={form.photoUrl} size="lg" />
            <label className={`${btnSecondaryCls} py-1.5 px-3 text-xs`}>
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Photo"}
              <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Full Name *</label>
              <input
                required
                value={form.fullName}
                onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Email *</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Contact Number *</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Dance Specialization *</label>
              <input
                required
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                className={inputCls}
                placeholder="Contemporary & Ballet"
              />
            </div>
            <div>
              <label className={labelCls}>Experience (Years)</label>
              <input
                type="number"
                min={0}
                value={form.experienceYears}
                onChange={(e) =>
                  setForm({ ...form, experienceYears: Number(e.target.value) })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Joining Date</label>
              <input
                type="date"
                value={form.joiningDate}
                onChange={(e) => setForm({ ...form, joiningDate: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Available Days</label>
              <input
                value={form.availableDays}
                onChange={(e) => setForm({ ...form, availableDays: e.target.value })}
                className={inputCls}
                placeholder="Mon,Tue,Wed,Thu,Fri"
              />
            </div>
            <div>
              <label className={labelCls}>Working Schedule</label>
              <input
                value={form.workingSchedule}
                onChange={(e) => setForm({ ...form, workingSchedule: e.target.value })}
                className={inputCls}
                placeholder="4:00 PM - 8:30 PM"
              />
            </div>
            <div>
              <label className={labelCls}>Qualifications</label>
              <input
                value={form.qualifications}
                onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Certificates</label>
              <input
                value={form.certificates}
                onChange={(e) => setForm({ ...form, certificates: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className={inputCls}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          <div>
            <label className={labelCls}>Instructor Bio</label>
            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : editingId ? "Save Changes" : "Create Instructor"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Instructor?"
        message={`Delete ${deleteTarget?.fullName} (${deleteTarget?.instructorCode})? Assigned batches will remain intact with unassigned instructor.`}
        confirmLabel="Delete Instructor"
      />
    </AppShell>
  );
}
