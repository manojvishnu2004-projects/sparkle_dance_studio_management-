"use client";

import React, { useEffect, useState } from "react";
import { Award, Calendar } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { Avatar, Card } from "@/components/ui";

interface PublicInstructor {
  id: string;
  fullName: string;
  photoUrl?: string | null;
  specialization: string;
  experienceYears: number;
  qualifications?: string | null;
  availableDays: string;
  bio?: string | null;
}

export default function PublicTeamPage() {
  const [instructors, setInstructors] = useState<PublicInstructor[]>([]);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => setInstructors(d.instructors || []));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Faculty & Choreographers
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Meet the dedicated educators leading our daily batches and stage productions.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {instructors.map((inst) => (
            <Card key={inst.id} className="p-6 flex flex-col sm:flex-row gap-5">
              <Avatar name={inst.fullName} src={inst.photoUrl} size="xl" />
              <div className="space-y-2">
                <h2 className="text-lg font-bold text-slate-900">{inst.fullName}</h2>
                <p className="text-xs font-bold text-violet-700">{inst.specialization}</p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-500" />
                  {inst.experienceYears} years teaching • {inst.qualifications || "Certified Faculty"}
                </p>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-blue-500" />
                  Studio Days: {inst.availableDays}
                </p>
                {inst.bio && (
                  <p className="text-sm text-slate-600 leading-relaxed pt-1">{inst.bio}</p>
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
