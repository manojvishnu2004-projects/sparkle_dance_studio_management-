"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sparkles, Lock, Mail, ArrowRight, ShieldCheck } from "lucide-react";
import { useToast } from "@/components/ToastProvider";
import { btnPrimaryCls, inputCls, labelCls } from "@/components/ui";

export default function LoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [email, setEmail] = useState("owner@danceflowpro.com");
  const [password, setPassword] = useState("DanceFlow2026!");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Sign in failed", description: data.error, type: "error" });
        setLoading(false);
        return;
      }

      toast({
        title: `Welcome back, ${data.user.name}`,
        description: `Signed in as ${data.user.role.replace("_", " ")}`,
      });

      if (data.user.role === "PARENT_STUDENT") {
        router.push("/portal");
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      toast({ title: "Network error", description: "Please try again.", type: "error" });
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: "OWNER" | "INSTRUCTOR" | "PARENT_STUDENT") {
    if (role === "OWNER") {
      setEmail("owner@danceflowpro.com");
      setPassword("DanceFlow2026!");
    } else if (role === "INSTRUCTOR") {
      setEmail("elena@danceflowpro.com");
      setPassword("Instructor2026!");
    } else {
      setEmail("parent@danceflowpro.com");
      setPassword("Student2026!");
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-slate-50">
      {/* Left Brand Panel */}
      <div className="lg:w-[46%] bg-[#0f172a] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 h-80 w-80 rounded-full bg-violet-600/20 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-blue-600/20 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-lg shrink-0">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <span className="text-base sm:text-lg font-bold tracking-tight font-[family-name:var(--font-display)] truncate">
              Sparkle Dance Studio, Nelamangala
            </span>
          </Link>
          <Link
            href="/"
            className="text-xs font-medium text-slate-300 hover:text-white transition-colors shrink-0"
          >
            ← Back to Studio Website
          </Link>
        </div>

        <div className="relative z-10 my-12">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-violet-500/15 border border-violet-400/25 text-violet-300 text-xs font-semibold mb-5">
            <ShieldCheck className="h-3.5 w-3.5" />
            Role-Based Studio Control Center
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold leading-tight font-[family-name:var(--font-display)]">
            Every student, batch, schedule & milestone in one place.
          </h1>
          <p className="text-slate-300 mt-4 text-sm sm:text-base leading-relaxed max-w-md">
            Manage daily attendance, conflict-free timetables, enquiry pipelines,
            competitions, student progress, and studio announcements seamlessly.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-slate-800 pt-6 text-xs text-slate-400">
          <div>
            <p className="text-white font-semibold text-base">100%</p>
            <p>Live DB Records</p>
          </div>
          <div>
            <p className="text-white font-semibold text-base">3 Roles</p>
            <p>Owner, Staff, Parent</p>
          </div>
          <div>
            <p className="text-white font-semibold text-base">PDF & XLSX</p>
            <p>Instant Reports</p>
          </div>
        </div>
      </div>

      {/* Right Sign-in Form */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-900/5 p-8">
          <h2 className="text-2xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Sign in to Sparkle Dance Studio
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Access your studio dashboard, instructor workspace, or family portal.
          </p>

          {/* Quick demo role selectors */}
          <div className="mt-6 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-2">
              Quick Demo Access (Click to Fill)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => fillDemo("OWNER")}
                className="px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-violet-400 hover:text-violet-700 transition-colors cursor-pointer"
              >
                Owner Admin
              </button>
              <button
                type="button"
                onClick={() => fillDemo("INSTRUCTOR")}
                className="px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-violet-400 hover:text-violet-700 transition-colors cursor-pointer"
              >
                Instructor
              </button>
              <button
                type="button"
                onClick={() => fillDemo("PARENT_STUDENT")}
                className="px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:border-violet-400 hover:text-violet-700 transition-colors cursor-pointer"
              >
                Parent Portal
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className={labelCls}>Email Address</label>
              <div className="relative">
                <Mail className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`${inputCls} pl-10`}
                  placeholder="owner@danceflowpro.com"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-violet-600 hover:text-violet-700"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputCls} pl-10`}
                  placeholder="••••••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`${btnPrimaryCls} w-full py-3 mt-2`}
            >
              <span>{loading ? "Signing in..." : "Sign In to Workspace"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
