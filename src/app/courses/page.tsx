"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, MapPin, Users, ArrowRight } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { Card } from "@/components/ui";
import { formatEnumLabel, formatTime12h } from "@/lib/utils";

interface PublicBatch {
  id: string;
  batchCode: string;
  name: string;
  danceStyle: string;
  level: string;
  classDays: string;
  startTime: string;
  endTime: string;
  room: string;
  maxCapacity: number;
  description?: string | null;
  instructor?: { fullName: string } | null;
  _count: { students: number };
}

export default function PublicCoursesPage() {
  const [batches, setBatches] = useState<PublicBatch[]>([]);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => setBatches(d.batches || []));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Dance Courses & Training Batches
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live enrollment availability across our studio programs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {batches.map((b) => (
            <Card key={b.id} className="p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-violet-700">
                    {b.danceStyle}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                    {formatEnumLabel(b.level)}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-2">{b.name}</h2>
                <p className="text-sm text-slate-600 mt-2">{b.description}</p>
                <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                  <p className="flex items-center gap-2">
                    <Clock className="h-3.5 w-3.5 text-blue-600" />
                    {b.classDays} • {formatTime12h(b.startTime)}–{formatTime12h(b.endTime)}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-emerald-600" />
                    {b.room}
                  </p>
                  <p className="flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-violet-600" />
                    Instructor: {b.instructor?.fullName || "Faculty"} •{" "}
                    {Math.max(0, b.maxCapacity - b._count.students)} spots open
                  </p>
                </div>
              </div>
              <Link
                href="/contact"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-violet-700 hover:underline"
              >
                Book Free Trial in this Batch <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
