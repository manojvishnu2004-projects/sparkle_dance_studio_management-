"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound, ArrowLeft, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { btnPrimaryCls, inputCls, labelCls } from "@/components/ui";

export default function ForgotPasswordPage() {
  const { toast } = useToast();
  const [step, setStep] = useState<"request" | "confirm" | "done">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function requestCode(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "request", email }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Error", description: data.error, type: "error" });
        return;
      }
      if (data.demoResetCode) setDemoCode(data.demoResetCode);
      setStep("confirm");
      toast({ title: "Reset code ready", description: data.message });
    } finally {
      setLoading(false);
    }
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "confirm", email, code, newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Reset failed", description: data.error, type: "error" });
        return;
      }
      setStep("done");
      toast({ title: "Password updated", description: data.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-xl p-8">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sign In
        </Link>

        <div className="h-12 w-12 rounded-2xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
          Reset Your Password
        </h1>

        {step === "request" && (
          <form onSubmit={requestCode} className="mt-5 space-y-4">
            <p className="text-sm text-slate-500">
              Enter your registered studio email to generate a secure password reset code.
            </p>
            <div>
              <label className={labelCls}>Registered Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={inputCls}
                placeholder="owner@danceflowpro.com"
              />
            </div>
            <button type="submit" disabled={loading} className={`${btnPrimaryCls} w-full`}>
              {loading ? "Generating..." : "Send Reset Code"}
            </button>
          </form>
        )}

        {step === "confirm" && (
          <form onSubmit={confirmReset} className="mt-5 space-y-4">
            {demoCode && (
              <div className="rounded-xl bg-violet-50 border border-violet-200 p-3 text-xs text-violet-900">
                <span className="font-semibold">Local Reset Code:</span>{" "}
                <code className="font-mono font-bold tracking-wider">{demoCode}</code>
              </div>
            )}
            <div>
              <label className={labelCls}>Reset Code</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={inputCls}
                placeholder="Enter 8-character code"
              />
            </div>
            <div>
              <label className={labelCls}>New Password (min 8 chars)</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={inputCls}
                placeholder="••••••••"
              />
            </div>
            <button type="submit" disabled={loading} className={`${btnPrimaryCls} w-full`}>
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        {step === "done" && (
          <div className="mt-6 text-center space-y-4">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
            <p className="text-sm text-slate-600">
              Your password has been updated securely.
            </p>
            <Link href="/login" className={`${btnPrimaryCls} w-full`}>
              Continue to Sign In
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
