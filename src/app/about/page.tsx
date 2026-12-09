"use client";

import React, { useEffect, useState } from "react";
import { Sparkles, Star, Award, ShieldCheck } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { Card } from "@/components/ui";

export default function AboutPage() {
  const [testimonials, setTestimonials] = useState<
    { id: string; authorName: string; authorRole: string; quote: string; rating: number }[]
  >([]);
  const [studioName, setStudioName] = useState("Sparkle Dance Studio, Nelamangala");

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => {
        setTestimonials(d.testimonials || []);
        if (d.settings?.studioName) setStudioName(d.settings.studioName);
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <PublicNavbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 space-y-14 w-full">
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-50 text-violet-700 text-xs font-bold">
            <Sparkles className="h-3.5 w-3.5" /> About Our Academy
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            {studioName}
          </h1>
          <p className="text-slate-600 leading-relaxed">
            Built to nurture expressive, confident dancers through structured curricula,
            sprung-floor studio rooms, attentive mentorship, and consistent progress tracking.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: Award,
              title: "Structured Technique",
              desc: "Clear progression pathways from Beginner Foundations to Pre-Professional Ensemble training.",
            },
            {
              icon: ShieldCheck,
              title: "Safe, Organized Studios",
              desc: "Three climate-controlled rooms with professional Marley & hardwood sprung floors.",
            },
            {
              icon: Sparkles,
              title: "Transparent Growth",
              desc: "Monthly skill evaluations, attendance transparency, and stage showcase opportunities.",
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6 space-y-3">
                <div className="h-11 w-11 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </Card>
            );
          })}
        </div>

        <section id="testimonials">
          <h2 className="text-2xl font-bold text-slate-900 mb-6 font-[family-name:var(--font-display)]">
            Parent & Student Testimonials
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((t) => (
              <Card key={t.id} className="p-6">
                <div className="flex gap-1 text-amber-400 mb-3">
                  {Array.from({ length: t.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-amber-400" />
                  ))}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <p className="text-xs font-bold text-slate-900 mt-4">{t.authorName}</p>
                <p className="text-xs text-slate-500">{t.authorRole}</p>
              </Card>
            ))}
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
