"use client";

import React, { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Save, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  StatusBadge,
  btnPrimaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { formatDate, formatEnumLabel } from "@/lib/utils";

interface ParticipantRow {
  studentId: string;
  role: string;
  award: string;
  student?: { id: string; studentCode: string; fullName: string; danceStyle: string };
}

interface EventDetail {
  id: string;
  title: string;
  category: string;
  eventDate: string;
  venue: string;
  description: string;
  scheduleDetails?: string | null;
  results?: string | null;
  achievements?: string | null;
  status: string;
  participants: ParticipantRow[];
  instructors: { instructor: { id: string; fullName: string } }[];
}

interface StudentOpt {
  id: string;
  studentCode: string;
  fullName: string;
}

interface InstructorOpt {
  id: string;
  fullName: string;
}

export default function EventDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { toast } = useToast();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [students, setStudents] = useState<StudentOpt[]>([]);
  const [instructors, setInstructors] = useState<InstructorOpt[]>([]);

  const [participants, setParticipants] = useState<ParticipantRow[]>([]);
  const [selectedInstructorIds, setSelectedInstructorIds] = useState<string[]>([]);
  const [results, setResults] = useState("");
  const [achievements, setAchievements] = useState("");
  const [newStudentId, setNewStudentId] = useState("");
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    const [eRes, sRes, iRes] = await Promise.all([
      fetch(`/api/events/${id}`),
      fetch("/api/students?status=ACTIVE"),
      fetch("/api/instructors?status=ACTIVE"),
    ]);
    if (eRes.ok) {
      const d = await eRes.json();
      setEvent(d.event);
      setParticipants(
        (d.event.participants || []).map((p: ParticipantRow) => ({
          studentId: p.student?.id || p.studentId,
          role: p.role || "Participant",
          award: p.award || "",
          student: p.student,
        }))
      );
      setSelectedInstructorIds(
        (d.event.instructors || []).map(
          (i: { instructor: { id: string } }) => i.instructor.id
        )
      );
      setResults(d.event.results || "");
      setAchievements(d.event.achievements || "");
    }
    if (sRes.ok) {
      const sd = await sRes.json();
      setStudents(sd.students || []);
    }
    if (iRes.ok) {
      const idata = await iRes.json();
      setInstructors(idata.instructors || []);
    }
  }, [id]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  function addParticipant() {
    if (!newStudentId) return;
    if (participants.some((p) => p.studentId === newStudentId)) return;
    const stu = students.find((s) => s.id === newStudentId);
    if (!stu) return;
    setParticipants((prev) => [
      ...prev,
      {
        studentId: stu.id,
        role: "Participant",
        award: "",
        student: { ...stu, danceStyle: "" },
      },
    ]);
    setNewStudentId("");
  }

  async function saveChanges() {
    setSaving(true);
    const res = await fetch(`/api/events/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        results,
        achievements,
        participants: participants.map((p) => ({
          studentId: p.studentId,
          role: p.role,
          award: p.award,
        })),
        instructorIds: selectedInstructorIds,
      }),
    });
    setSaving(false);
    if (res.ok) {
      toast({ title: "Event participants & results saved" });
      loadData();
    } else {
      toast({ title: "Save failed", type: "error" });
    }
  }

  if (!event) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-400">Loading event...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="flex items-center justify-between mb-5">
        <Link
          href="/events"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>
        <button onClick={saveChanges} disabled={saving} className={btnPrimaryCls}>
          <Save className="h-4 w-4" />
          {saving ? "Saving..." : "Save Event Roster & Results"}
        </button>
      </div>

      <Card className="p-6 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-bold uppercase text-violet-700">
            {formatEnumLabel(event.category)}
          </span>
          <StatusBadge status={event.status} />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 mt-1">{event.title}</h1>
        <p className="text-sm text-slate-500 mt-1">
          {formatDate(event.eventDate)} • {event.venue}
        </p>
        <p className="text-sm text-slate-700 mt-3">{event.description}</p>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="p-5 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Results & Coordinators</h3>
          <div>
            <label className={labelCls}>Results Summary</label>
            <textarea
              rows={2}
              value={results}
              onChange={(e) => setResults(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Achievements / Awards</label>
            <textarea
              rows={2}
              value={achievements}
              onChange={(e) => setAchievements(e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Assigned Instructors</label>
            <div className="space-y-1.5 mt-1">
              {instructors.map((inst) => (
                <label key={inst.id} className="flex items-center gap-2 text-xs text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedInstructorIds.includes(inst.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedInstructorIds((prev) => [...prev, inst.id]);
                      } else {
                        setSelectedInstructorIds((prev) =>
                          prev.filter((x) => x !== inst.id)
                        );
                      }
                    }}
                    className="rounded border-slate-300 text-violet-600"
                  />
                  {inst.fullName}
                </label>
              ))}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-2 p-5">
          <h3 className="text-sm font-bold text-slate-900 mb-4">
            Student Participants ({participants.length})
          </h3>

          <div className="flex gap-2 mb-4">
            <select
              value={newStudentId}
              onChange={(e) => setNewStudentId(e.target.value)}
              className={inputCls}
            >
              <option value="">Select student to add...</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.fullName} ({s.studentCode})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={addParticipant}
              className={btnPrimaryCls}
            >
              <Plus className="h-4 w-4" />
              Add
            </button>
          </div>

          <div className="space-y-2.5">
            {participants.map((p, idx) => (
              <div
                key={p.studentId}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div className="sm:col-span-4 text-sm font-semibold text-slate-900">
                  {p.student?.fullName}
                  <span className="block text-[11px] font-mono text-slate-400">
                    {p.student?.studentCode}
                  </span>
                </div>
                <div className="sm:col-span-4">
                  <input
                    value={p.role}
                    onChange={(e) =>
                      setParticipants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, role: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Role (e.g. Soloist)"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-3">
                  <input
                    value={p.award}
                    onChange={(e) =>
                      setParticipants((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, award: e.target.value } : item
                        )
                      )
                    }
                    placeholder="Award / Medal"
                    className={inputCls}
                  />
                </div>
                <div className="sm:col-span-1 text-right">
                  <button
                    onClick={() =>
                      setParticipants((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
