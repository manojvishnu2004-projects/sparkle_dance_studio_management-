"use client";

import React, { useState } from "react";
import { CheckCircle2, Send } from "lucide-react";
import { btnPrimaryCls, inputCls, labelCls } from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { DANCE_STYLES } from "@/lib/utils";

interface BatchOption {
  id: string;
  name: string;
  danceStyle: string;
}

export function PublicEnquiryForm({
  batches = [],
  sourceDefault = "Free Trial Form",
}: {
  batches?: BatchOption[];
  sourceDefault?: string;
}) {
  const { toast } = useToast();
  const [submittedCode, setSubmittedCode] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    studentName: "",
    parentName: "",
    contactNumber: "",
    email: "",
    age: 12,
    interestedStyle: "Contemporary",
    preferredBatchId: "",
    source: sourceDefault,
    notes: "",
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/public/enquiry", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const data = await res.json();
    setSubmitting(false);

    if (!res.ok) {
      toast({ title: "Submission error", description: data.error, type: "error" });
      return;
    }

    setSubmittedCode(data.enquiry.enquiryCode);
    toast({
      title: "Enquiry Received!",
      description: `Reference ${data.enquiry.enquiryCode} is now in our studio dashboard.`,
    });
  }

  if (submittedCode) {
    return (
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-8 text-center space-y-3">
        <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
        <h3 className="text-lg font-bold text-slate-900">
          Trial & Enquiry Request Received!
        </h3>
        <p className="text-sm text-slate-600">
          Your reference code is{" "}
          <span className="font-mono font-bold text-emerald-800">{submittedCode}</span>.
          Our studio coordinator will reach out shortly to confirm your session.
        </p>
        <button
          onClick={() => {
            setSubmittedCode(null);
            setForm({
              studentName: "",
              parentName: "",
              contactNumber: "",
              email: "",
              age: 12,
              interestedStyle: "Contemporary",
              preferredBatchId: "",
              source: sourceDefault,
              notes: "",
            });
          }}
          className="text-xs font-semibold text-violet-700 underline cursor-pointer"
        >
          Submit another enquiry
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className={labelCls}>Student Full Name *</label>
          <input
            required
            value={form.studentName}
            onChange={(e) => setForm({ ...form, studentName: e.target.value })}
            className={inputCls}
            placeholder="Ava Thompson"
          />
        </div>
        <div>
          <label className={labelCls}>Student Age *</label>
          <input
            type="number"
            min={3}
            max={90}
            required
            value={form.age}
            onChange={(e) => setForm({ ...form, age: Number(e.target.value) })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Parent / Guardian Name *</label>
          <input
            required
            value={form.parentName}
            onChange={(e) => setForm({ ...form, parentName: e.target.value })}
            className={inputCls}
            placeholder="Claire Thompson (or Self)"
          />
        </div>
        <div>
          <label className={labelCls}>Phone / WhatsApp Number *</label>
          <input
            required
            value={form.contactNumber}
            onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
            className={inputCls}
            placeholder="+1 (512) 555-0199"
          />
        </div>
        <div>
          <label className={labelCls}>Email Address</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className={inputCls}
            placeholder="parent@example.com"
          />
        </div>
        <div>
          <label className={labelCls}>Interested Dance Style *</label>
          <select
            value={form.interestedStyle}
            onChange={(e) => setForm({ ...form, interestedStyle: e.target.value })}
            className={inputCls}
          >
            {DANCE_STYLES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        {batches.length > 0 && (
          <div className="sm:col-span-2">
            <label className={labelCls}>Preferred Batch / Class</label>
            <select
              value={form.preferredBatchId}
              onChange={(e) => setForm({ ...form, preferredBatchId: e.target.value })}
              className={inputCls}
            >
              <option value="">Help me choose the right batch</option>
              {batches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.danceStyle})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div>
        <label className={labelCls}>Goals or Prior Experience</label>
        <textarea
          rows={3}
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          className={inputCls}
          placeholder="Tell us about your preferred days, prior dance training, or trial goals..."
        />
      </div>

      <button type="submit" disabled={submitting} className={`${btnPrimaryCls} w-full py-3`}>
        <Send className="h-4 w-4" />
        {submitting ? "Submitting..." : "Request Free Trial & Register Enquiry"}
      </button>
    </form>
  );
}
