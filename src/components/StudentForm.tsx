"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, Save, ArrowLeft } from "lucide-react";
import Link from "next/link";
import {
  Avatar,
  Card,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { DANCE_STYLES, STUDENT_LEVELS, calculateAge, formatEnumLabel, toDateKey } from "@/lib/utils";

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

export interface StudentFormData {
  id?: string;
  studentCode?: string;
  fullName: string;
  photoUrl: string;
  dateOfBirth: string;
  gender: string;
  parentName: string;
  parentContact: string;
  email: string;
  address: string;
  emergencyContact: string;
  admissionDate: string;
  danceStyle: string;
  batchId: string;
  instructorId: string;
  level: string;
  status: string;
  notes: string;
}

export function StudentForm({
  initialData,
  mode,
}: {
  initialData?: Partial<StudentFormData>;
  mode: "create" | "edit";
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [batches, setBatches] = useState<BatchOpt[]>([]);
  const [instructors, setInstructors] = useState<InstructorOpt[]>([]);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState<StudentFormData>({
    fullName: initialData?.fullName || "",
    photoUrl: initialData?.photoUrl || "",
    dateOfBirth: initialData?.dateOfBirth
      ? toDateKey(initialData.dateOfBirth)
      : "2012-05-15",
    gender: initialData?.gender || "Female",
    parentName: initialData?.parentName || "",
    parentContact: initialData?.parentContact || "",
    email: initialData?.email || "",
    address: initialData?.address || "",
    emergencyContact: initialData?.emergencyContact || "",
    admissionDate: initialData?.admissionDate
      ? toDateKey(initialData.admissionDate)
      : toDateKey(new Date()),
    danceStyle: initialData?.danceStyle || "Contemporary",
    batchId: initialData?.batchId || "",
    instructorId: initialData?.instructorId || "",
    level: initialData?.level || "BEGINNER",
    status: initialData?.status || "ACTIVE",
    notes: initialData?.notes || "",
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/batches").then((r) => r.json()),
      fetch("/api/instructors").then((r) => r.json()),
    ]).then(([bData, iData]) => {
      setBatches(bData.batches || []);
      setInstructors(iData.instructors || []);
    });
  }, []);

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "students");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    setUploading(false);
    if (res.ok) {
      const data = await res.json();
      setForm((prev) => ({ ...prev, photoUrl: data.fileUrl }));
      toast({ title: "Photo uploaded" });
    } else {
      const err = await res.json();
      toast({ title: "Upload failed", description: err.error, type: "error" });
    }
  }

  function handleBatchChange(batchId: string) {
    const selected = batches.find((b) => b.id === batchId);
    setForm((prev) => ({
      ...prev,
      batchId,
      danceStyle: selected?.danceStyle || prev.danceStyle,
      instructorId: selected?.instructorId || prev.instructorId,
    }));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url =
      mode === "create" ? "/api/students" : `/api/students/${initialData?.id}`;
    const method = mode === "create" ? "POST" : "PATCH";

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
      title: mode === "create" ? "Student Registered" : "Student Updated",
      description: `${data.student.fullName} (${data.student.studentCode})`,
    });
    router.push(`/students/${data.student.id}`);
    router.refresh();
  }

  const computedAge = form.dateOfBirth ? calculateAge(form.dateOfBirth) : 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          href={mode === "edit" && initialData?.id ? `/students/${initialData.id}` : "/students/all"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>
        <div className="text-xs font-medium text-slate-500">
          {initialData?.studentCode
            ? `Student ID: ${initialData.studentCode}`
            : "Student ID auto-generated on save"}
        </div>
      </div>

      <Card className="p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-slate-100">
          <Avatar name={form.fullName || "New Student"} src={form.photoUrl} size="xl" />
          <div>
            <h3 className="text-sm font-bold text-slate-900">Student Profile Photo</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upload PNG, JPG, or WebP portrait (max 10 MB).
            </p>
            <label className={`${btnSecondaryCls} mt-3 py-1.5 px-3 text-xs`}>
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Photo"}
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div>
            <label className={labelCls}>Full Name *</label>
            <input
              type="text"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              className={inputCls}
              placeholder="Maya Lin"
            />
          </div>

          <div>
            <label className={labelCls}>
              Date of Birth * (Auto Age: {computedAge} yrs)
            </label>
            <input
              type="date"
              required
              value={form.dateOfBirth}
              onChange={(e) => setForm({ ...form, dateOfBirth: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Gender</label>
            <select
              value={form.gender}
              onChange={(e) => setForm({ ...form, gender: e.target.value })}
              className={inputCls}
            >
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Non-binary">Non-binary</option>
              <option value="Prefer not to say">Prefer not to say</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>Parent / Guardian Name *</label>
            <input
              type="text"
              required
              value={form.parentName}
              onChange={(e) => setForm({ ...form, parentName: e.target.value })}
              className={inputCls}
              placeholder="Grace Lin (or Self for adults)"
            />
          </div>

          <div>
            <label className={labelCls}>Parent Contact Number *</label>
            <input
              type="text"
              required
              value={form.parentContact}
              onChange={(e) => setForm({ ...form, parentContact: e.target.value })}
              className={inputCls}
              placeholder="+1 (512) 555-0201"
            />
          </div>

          <div>
            <label className={labelCls}>Emergency Contact *</label>
            <input
              type="text"
              required
              value={form.emergencyContact}
              onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
              className={inputCls}
              placeholder="+1 (512) 555-0299"
            />
          </div>

          <div>
            <label className={labelCls}>Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={inputCls}
              placeholder="family@example.com"
            />
          </div>

          <div className="md:col-span-2">
            <label className={labelCls}>Residential Address</label>
            <input
              type="text"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className={inputCls}
              placeholder="118 Oakridge Lane, Austin, TX"
            />
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-sm font-bold text-slate-900 mb-4">
          Studio Enrollment & Batch Allocation
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelCls}>Admission Date</label>
            <input
              type="date"
              value={form.admissionDate}
              onChange={(e) => setForm({ ...form, admissionDate: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Assigned Batch</label>
            <select
              value={form.batchId}
              onChange={(e) => handleBatchChange(e.target.value)}
              className={inputCls}
            >
              <option value="">Unassigned</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.danceStyle})
                </option>
              ))}
            </select>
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
            <label className={labelCls}>Skill Level</label>
            <select
              value={form.level}
              onChange={(e) => setForm({ ...form, level: e.target.value })}
              className={inputCls}
            >
              {STUDENT_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {formatEnumLabel(lvl)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={labelCls}>Student Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className={inputCls}
            >
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
              <option value="ARCHIVED">Archived</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <label className={labelCls}>Additional Notes</label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className={inputCls}
              placeholder="Medical considerations, rehearsal goals, parent preferences..."
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 mt-6 pt-5 border-t border-slate-100">
          <Link href="/students/all" className={btnSecondaryCls}>
            Cancel
          </Link>
          <button type="submit" disabled={saving} className={btnPrimaryCls}>
            <Save className="h-4 w-4" />
            {saving
              ? "Saving..."
              : mode === "create"
                ? "Register Student"
                : "Save Changes"}
          </button>
        </div>
      </Card>
    </form>
  );
}
