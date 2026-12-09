"use client";

import React, { useEffect, useState } from "react";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { Card, StatusBadge } from "@/components/ui";
import { formatTime12h } from "@/lib/utils";

interface PublicSession {
  id: string;
  title: string;
  danceStyle: string;
  dateKey: string;
  startTime: string;
  endTime: string;
  room: string;
  status: string;
  cancellationReason?: string | null;
  instructor?: { fullName: string } | null;
}

export default function PublicSchedulePage() {
  const [sessions, setSessions] = useState<PublicSession[]>([]);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => setSessions(d.sessions || []));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Studio Class Timetable
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upcoming scheduled classes, studio rooms, and any holiday or cancellation notices.
          </p>
        </div>

        <div className="space-y-3">
          {sessions.map((s) => (
            <Card key={s.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex items-center gap-1 text-xs font-mono font-bold text-violet-700">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {s.dateKey}
                  </span>
                  <StatusBadge status={s.status} />
                </div>
                <h2 className="text-base font-bold text-slate-900 mt-1">{s.title}</h2>
                <div className="flex flex-wrap gap-4 text-xs text-slate-600 mt-1">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatTime12h(s.startTime)} – {formatTime12h(s.endTime)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {s.room}
                  </span>
                  <span>Instructor: {s.instructor?.fullName || "Studio"}</span>
                </div>
                {s.cancellationReason && (
                  <p className="text-xs text-rose-700 font-medium mt-1">
                    Notice: {s.cancellationReason}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
