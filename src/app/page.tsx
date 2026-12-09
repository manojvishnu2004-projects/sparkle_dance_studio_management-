"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  MapPin,
  Sparkles,
  Star,
  Clock,
  Award,
} from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { PublicEnquiryForm } from "@/components/PublicEnquiryForm";
import { Avatar, Card, StatusBadge } from "@/components/ui";
import { formatDate, formatEnumLabel, formatTime12h } from "@/lib/utils";

interface PublicData {
  settings: {
    studioName: string;
    tagline: string;
    email: string;
    phone: string;
    address: string;
    hours: string;
  } | null;
  batches: {
    id: string;
    name: string;
    danceStyle: string;
    level: string;
    classDays: string;
    startTime: string;
    endTime: string;
    room: string;
    description?: string | null;
    instructor?: { fullName: string } | null;
  }[];
  instructors: {
    id: string;
    fullName: string;
    photoUrl?: string | null;
    specialization: string;
    experienceYears: number;
    bio?: string | null;
  }[];
  events: {
    id: string;
    title: string;
    category: string;
    eventDate: string;
    venue: string;
    coverImageUrl?: string | null;
    status: string;
  }[];
  media: {
    id: string;
    title: string;
    caption?: string | null;
    fileUrl: string;
  }[];
  testimonials: {
    id: string;
    authorName: string;
    authorRole: string;
    quote: string;
    rating: number;
  }[];
}

export default function PublicHomePage() {
  const [data, setData] = useState<PublicData | null>(null);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => setData(d));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <PublicNavbar />

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-[#0f172a] text-white">
        <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-violet-600/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 left-0 h-96 w-96 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28 relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-300 text-xs font-semibold">
              <Sparkles className="h-3.5 w-3.5" />
              {data?.settings?.studioName || "Sparkle Dance Studio, Nelamangala"}
            </span>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.1] font-[family-name:var(--font-display)]">
              Where Rhythm Meets{" "}
              <span className="bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent">
                Precision & Artistry
              </span>
            </h1>
            <p className="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
              {data?.settings?.tagline ||
                "Structured training across Contemporary, Classical Ballet, Hip-Hop, Kathak, and Latin styles — guided by master choreographers and transparent student progress tracking."}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-violet-600/25 hover:from-violet-700 hover:to-blue-700 transition-all"
              >
                Book a Free Trial Class
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/60 px-6 py-3.5 text-sm font-semibold text-white hover:bg-slate-800 transition-all"
              >
                Explore Dance Courses
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/5 border border-white/10 p-6 backdrop-blur-md space-y-4">
              <p className="text-xs font-bold uppercase tracking-wider text-violet-300">
                Studio Highlights
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <p className="text-2xl font-bold text-white">
                    {data?.batches.length || 5}+
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Active Training Batches</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <p className="text-2xl font-bold text-white">
                    {data?.instructors.length || 4}+
                  </p>
                  <p className="text-xs text-slate-400 mt-1">Specialist Faculty</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <p className="text-2xl font-bold text-white">All Ages</p>
                  <p className="text-xs text-slate-400 mt-1">Youth & Adult Programs</p>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900/70 border border-slate-800">
                  <p className="text-2xl font-bold text-white">Stage</p>
                  <p className="text-xs text-slate-400 mt-1">Showcases & Competitions</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Courses */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
              Curated Curriculum
            </span>
            <h2 className="text-3xl font-bold text-slate-900 mt-1 font-[family-name:var(--font-display)]">
              Dance Courses & Active Batches
            </h2>
          </div>
          <Link href="/courses" className="text-sm font-semibold text-violet-700 hover:underline">
            View all courses →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {(data?.batches || []).slice(0, 6).map((b) => (
            <Card key={b.id} className="p-6 hover:shadow-md transition-all">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-violet-700">
                  {b.danceStyle}
                </span>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700">
                  {formatEnumLabel(b.level)}
                </span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mt-2">{b.name}</h3>
              <p className="text-xs text-slate-600 mt-2 line-clamp-2">
                {b.description || "Structured studio training with personalized feedback."}
              </p>
              <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-blue-600" />
                  {b.classDays} • {formatTime12h(b.startTime)}–{formatTime12h(b.endTime)}
                </p>
                <p>Faculty: {b.instructor?.fullName || "Studio Faculty"}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Faculty Spotlight */}
      <section className="bg-slate-50 py-16 border-y border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Learn From Masters
              </span>
              <h2 className="text-3xl font-bold text-slate-900 mt-1 font-[family-name:var(--font-display)]">
                Our Dance Instructors
              </h2>
            </div>
            <Link href="/team" className="text-sm font-semibold text-violet-700 hover:underline">
              Meet full faculty →
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {(data?.instructors || []).map((inst) => (
              <Card key={inst.id} className="p-5 text-center">
                <div className="flex justify-center">
                  <Avatar name={inst.fullName} src={inst.photoUrl} size="xl" />
                </div>
                <h3 className="text-base font-bold text-slate-900 mt-4">
                  {inst.fullName}
                </h3>
                <p className="text-xs font-semibold text-violet-700 mt-0.5">
                  {inst.specialization}
                </p>
                <p className="text-xs text-slate-500 mt-2 flex items-center justify-center gap-1">
                  <Award className="h-3.5 w-3.5 text-amber-500" />
                  {inst.experienceYears} years experience
                </p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Events & Gallery */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
              Upcoming Events & Showcases
            </h2>
            <Link href="/events-public" className="text-xs font-semibold text-violet-700 hover:underline">
              All Events →
            </Link>
          </div>
          <div className="space-y-4">
            {(data?.events || []).slice(0, 3).map((ev) => (
              <Card key={ev.id} className="p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-blue-600 flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDate(ev.eventDate)}
                    </span>
                    <StatusBadge status={ev.status} />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{ev.title}</h3>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <MapPin className="h-3.5 w-3.5" />
                    {ev.venue}
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
              Studio Gallery Highlights
            </h2>
            <Link href="/showcase" className="text-xs font-semibold text-violet-700 hover:underline">
              Full Gallery →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {(data?.media || []).slice(0, 4).map((m) => (
              <div key={m.id} className="rounded-2xl overflow-hidden border border-slate-200 aspect-[16/10] bg-slate-900">
                <img src={m.fileUrl} alt={m.title} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="bg-slate-50 py-16 border-t border-slate-200/70">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl font-bold text-slate-900 text-center mb-8 font-[family-name:var(--font-display)]">
            What Families & Dancers Say
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {(data?.testimonials || []).map((t) => (
              <Card key={t.id} className="p-5 flex flex-col justify-between">
                <div>
                  <div className="flex gap-0.5 text-amber-400 mb-3">
                    {Array.from({ length: t.rating }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-amber-400" />
                    ))}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    &ldquo;{t.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100">
                  <p className="text-xs font-bold text-slate-900">{t.authorName}</p>
                  <p className="text-[11px] text-slate-500">{t.authorRole}</p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Free Trial Registration Section */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
        <Card className="p-8 shadow-xl shadow-slate-900/5">
          <div className="text-center mb-6">
            <span className="text-xs font-bold uppercase tracking-wider text-violet-700">
              Start Dancing With Us
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1 font-[family-name:var(--font-display)]">
              Free Trial Registration & Online Enquiry
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              Submit your interest online — every enquiry flows directly into our studio coordinator dashboard.
            </p>
          </div>
          <PublicEnquiryForm batches={data?.batches || []} />
        </Card>
      </section>

      <PublicFooter />
    </div>
  );
}
