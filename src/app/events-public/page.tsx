"use client";

import React, { useEffect, useState } from "react";
import { Calendar, MapPin, Trophy } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { Card, StatusBadge } from "@/components/ui";
import { formatDate, formatEnumLabel } from "@/lib/utils";

interface PublicEvent {
  id: string;
  title: string;
  category: string;
  eventDate: string;
  venue: string;
  description: string;
  achievements?: string | null;
  coverImageUrl?: string | null;
  status: string;
}

export default function PublicEventsPage() {
  const [events, setEvents] = useState<PublicEvent[]>([]);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => setEvents(d.events || []));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Events, Workshops & Competitions
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Upcoming showcases and recent studio competition achievements.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {events.map((ev) => (
            <Card key={ev.id} className="overflow-hidden flex flex-col">
              {ev.coverImageUrl && (
                <div className="h-48 bg-slate-900">
                  <img
                    src={ev.coverImageUrl}
                    alt={ev.title}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
              <div className="p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase text-violet-700">
                    {formatEnumLabel(ev.category)}
                  </span>
                  <StatusBadge status={ev.status} />
                </div>
                <h2 className="text-xl font-bold text-slate-900">{ev.title}</h2>
                <p className="text-sm text-slate-600">{ev.description}</p>
                <div className="text-xs text-slate-500 space-y-1 pt-2">
                  <p className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-blue-600" />
                    {formatDate(ev.eventDate)}
                  </p>
                  <p className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 text-rose-500" />
                    {ev.venue}
                  </p>
                </div>
                {ev.achievements && (
                  <p className="text-xs font-semibold text-amber-800 bg-amber-50 p-2.5 rounded-xl flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-amber-600 shrink-0" />
                    {ev.achievements}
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
