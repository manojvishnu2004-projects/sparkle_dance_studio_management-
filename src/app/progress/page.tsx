"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, TrendingUp, Award, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  Modal,
  PageHeader,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { STUDENT_LEVELS, formatEnumLabel, toDateKey } from "@/lib/utils";

interface ProgressItem {
  id: string;
  recordMonth: string;
  skillLevel: string;
  techniquesLearned: string;
  performanceScore: number;
  rhythmScore: number;
  postureScore: number;
  expressionScore: number;
  trainingProgress: string;
  competitionParticipation?: string | null;
  achievements?: string | null;
  observations?: string | null;
  areasForImprovement?: string | null;
  student: {
    id: string;
    studentCode: string;
    fullName: string;
    danceStyle: string;
    batch?: { name: string } | null;
  };
  instructor?: { fullName: string } | null;
}

interface StudentOpt {
  id: string;
  studentCode: string;
  fullName: string;
}

const EMPTY_FORM = {
  studentId: "",
  recordMonth: toDateKey(new Date()).slice(0, 7),
  skillLevel: "INTERMEDIATE",
  techniquesLearned: "",
  performanceScore: 88,
  rhythmScore: 86,
  postureScore: 85,
  expressionScore: 90,
  trainingProgress: "",
  competitionParticipation: "",
  achievements: "",
  observations: "",
  areasForImprovement: "",
};

export default function ProgressPage() {
  const { toast } = useToast();
  const [records, setRecords] = useState<ProgressItem[]>([]);
  const [students, setStudents] = useState<StudentOpt[]>([]);
  const [filterStudent, setFilterStudent] = useState("ALL");
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (filterStudent !== "ALL") params.set("studentId", filterStudent);
    const [pRes, sRes] = await Promise.all([
      fetch(`/api/progress?${params.toString()}`),
      fetch("/api/students?status=ACTIVE"),
    ]);
    if (pRes.ok) {
      const pd = await pRes.json();
      setRecords(pd.records || []);
    }
    if (sRes.ok) {
      const sd = await sRes.json();
      setStudents(sd.students || []);
    }
    setLoading(false);
  }, [filterStudent]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/progress", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSaving(false);

    if (!res.ok) {
      toast({ title: "Save failed", description: data.error, type: "error" });
      return;
    }

    toast({ title: "Progress Evaluation Recorded" });
    setModalOpen(false);
    setForm(EMPTY_FORM);
    loadData();
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/progress/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "Progress entry removed" });
      loadData();
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Student Progress Management"
        subtitle="Track skill mastery, monthly assessments, instructor observations, achievements & growth areas."
        actions={
          <button
            onClick={() => {
              setForm({
                ...EMPTY_FORM,
                studentId: students[0]?.id || "",
              });
              setModalOpen(true);
            }}
            className={btnPrimaryCls}
          >
            <Plus className="h-4 w-4" />
            Log Progress Evaluation
          </button>
        }
      />

      <Card className="p-4 mb-6 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 w-full max-w-md">
          <TrendingUp className="h-5 w-5 text-violet-600 shrink-0" />
          <select
            value={filterStudent}
            onChange={(e) => setFilterStudent(e.target.value)}
            className={inputCls}
          >
            <option value="ALL">All Students</option>
            {students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.fullName} ({s.studentCode})
              </option>
            ))}
          </select>
        </div>
        <span className="text-xs font-semibold text-slate-500">
          {records.length} evaluations logged
        </span>
      </Card>

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading progress evaluations...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {records.map((r) => (
            <Card key={r.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-mono font-bold text-violet-700">
                    {r.recordMonth} • {formatEnumLabel(r.skillLevel)}
                  </span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {r.student.fullName}{" "}
                    <span className="text-xs font-normal text-slate-500">
                      ({r.student.studentCode})
                    </span>
                  </h3>
                  <p className="text-xs text-slate-500">
                    {r.student.danceStyle} • Evaluated by {r.instructor?.fullName || "Faculty"}
                  </p>
                </div>
                <button
                  onClick={() => handleDelete(r.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                  title="Delete evaluation"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {/* 4 Assessment Score Bars */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                {[
                  { label: "Performance", val: r.performanceScore },
                  { label: "Rhythm", val: r.rhythmScore },
                  { label: "Posture", val: r.postureScore },
                  { label: "Expression", val: r.expressionScore },
                ].map((m) => (
                  <div key={m.label}>
                    <div className="flex justify-between text-[11px] font-semibold">
                      <span className="text-slate-600">{m.label}</span>
                      <span className="text-slate-900">{m.val}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 mt-1 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-violet-600 to-blue-600"
                        style={{ width: `${m.val}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-xs">
                <p>
                  <strong className="text-slate-800">Techniques Learned:</strong>{" "}
                  <span className="text-slate-600">{r.techniquesLearned}</span>
                </p>
                <p>
                  <strong className="text-slate-800">Training Progress:</strong>{" "}
                  <span className="text-slate-600">{r.trainingProgress}</span>
                </p>
                {r.observations && (
                  <p>
                    <strong className="text-slate-800">Instructor Observations:</strong>{" "}
                    <span className="text-slate-600">{r.observations}</span>
                  </p>
                )}
                {r.areasForImprovement && (
                  <p>
                    <strong className="text-slate-800">Areas for Improvement:</strong>{" "}
                    <span className="text-slate-600">{r.areasForImprovement}</span>
                  </p>
                )}
                {r.achievements && (
                  <p className="flex items-center gap-1.5 text-emerald-700 font-semibold pt-1">
                    <Award className="h-4 w-4 shrink-0" />
                    {r.achievements}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Log Student Progress Evaluation"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className={labelCls}>Student *</label>
              <select
                required
                value={form.studentId}
                onChange={(e) => setForm({ ...form, studentId: e.target.value })}
                className={inputCls}
              >
                <option value="">Select student...</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.fullName} ({s.studentCode})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Month *</label>
              <input
                type="month"
                required
                value={form.recordMonth}
                onChange={(e) => setForm({ ...form, recordMonth: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Skill Level</label>
              <select
                value={form.skillLevel}
                onChange={(e) => setForm({ ...form, skillLevel: e.target.value })}
                className={inputCls}
              >
                {STUDENT_LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {formatEnumLabel(l)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Performance (1-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.performanceScore}
                onChange={(e) => setForm({ ...form, performanceScore: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Rhythm (1-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.rhythmScore}
                onChange={(e) => setForm({ ...form, rhythmScore: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Posture (1-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.postureScore}
                onChange={(e) => setForm({ ...form, postureScore: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Expression (1-100)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={form.expressionScore}
                onChange={(e) => setForm({ ...form, expressionScore: Number(e.target.value) })}
                className={inputCls}
              />
            </div>
          </div>

          <div>
            <label className={labelCls}>Techniques Learned *</label>
            <input
              required
              value={form.techniquesLearned}
              onChange={(e) => setForm({ ...form, techniquesLearned: e.target.value })}
              className={inputCls}
              placeholder="Spiral turns, floor inversions, phrasing..."
            />
          </div>

          <div>
            <label className={labelCls}>Training Progress *</label>
            <textarea
              rows={2}
              required
              value={form.trainingProgress}
              onChange={(e) => setForm({ ...form, trainingProgress: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Achievements / Certificates</label>
              <input
                value={form.achievements}
                onChange={(e) => setForm({ ...form, achievements: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Competition Participation</label>
              <input
                value={form.competitionParticipation}
                onChange={(e) =>
                  setForm({ ...form, competitionParticipation: e.target.value })
                }
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Instructor Observations</label>
              <input
                value={form.observations}
                onChange={(e) => setForm({ ...form, observations: e.target.value })}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Areas for Improvement</label>
              <input
                value={form.areasForImprovement}
                onChange={(e) => setForm({ ...form, areasForImprovement: e.target.value })}
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setModalOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              {saving ? "Saving..." : "Save Evaluation"}
            </button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
