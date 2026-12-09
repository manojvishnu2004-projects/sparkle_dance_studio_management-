"use client";

import React, { useEffect, useState } from "react";
import { Mail, MapPin, Phone, Clock } from "lucide-react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { PublicEnquiryForm } from "@/components/PublicEnquiryForm";
import { Card } from "@/components/ui";

export default function ContactPage() {
  const [settings, setSettings] = useState<{
    studioName: string;
    email: string;
    phone: string;
    address: string;
    hours: string;
  } | null>(null);
  const [batches, setBatches] = useState<{ id: string; name: string; danceStyle: string }[]>([]);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => {
        setSettings(d.settings);
        setBatches(d.batches || []);
      });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Contact Us & Free Trial Registration
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Submit an online enquiry or schedule a complimentary trial class. Your enquiry appears immediately in our owner dashboard.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Card className="p-6 space-y-5 h-fit">
            <h2 className="text-base font-bold text-slate-900">
              {settings?.studioName || "Sparkle Dance Studio, Nelamangala"}
            </h2>
            <div className="space-y-4 text-sm text-slate-600">
              <p className="flex items-start gap-3">
                <MapPin className="h-4 w-4 text-violet-600 shrink-0 mt-1" />
                <span>{settings?.address || "742 Performing Arts Blvd, Austin, TX"}</span>
              </p>
              <p className="flex items-center gap-3">
                <Phone className="h-4 w-4 text-violet-600 shrink-0" />
                <span>{settings?.phone || "+1 (512) 555-0194"}</span>
              </p>
              <p className="flex items-center gap-3">
                <Mail className="h-4 w-4 text-violet-600 shrink-0" />
                <span>{settings?.email || "hello@danceflowpro.studio"}</span>
              </p>
              <p className="flex items-start gap-3">
                <Clock className="h-4 w-4 text-violet-600 shrink-0 mt-1" />
                <span>{settings?.hours || "Mon - Sat: 7:00 AM - 9:00 PM"}</span>
              </p>
            </div>
          </Card>

          <Card className="lg:col-span-2 p-6 sm:p-8">
            <h2 className="text-lg font-bold text-slate-900 mb-5">
              Online Enquiry & Free Trial Form
            </h2>
            <PublicEnquiryForm batches={batches} sourceDefault="Contact / Free Trial Page" />
          </Card>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
