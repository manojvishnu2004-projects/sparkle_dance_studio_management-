"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles, Menu, X, ArrowRight } from "lucide-react";

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/courses", label: "Dance Courses" },
  { href: "/team", label: "Instructors" },
  { href: "/schedule", label: "Timetable" },
  { href: "/showcase", label: "Gallery" },
  { href: "/events-public", label: "Events" },
  { href: "/contact", label: "Free Trial & Contact" },
];

export function PublicNavbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 flex items-center justify-center shadow-md shadow-violet-600/20">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <span className="text-base sm:text-lg font-bold text-slate-900 tracking-tight font-[family-name:var(--font-display)]">
            Sparkle Dance Studio, Nelamangala
          </span>
        </Link>

        <nav className="hidden lg:flex items-center gap-1">
          {PUBLIC_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                pathname === l.href
                  ? "bg-violet-50 text-violet-700"
                  : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2.5">
          <Link
            href="/contact"
            className="px-4 py-2 rounded-xl border border-violet-200 bg-violet-50 text-violet-700 text-xs font-semibold hover:bg-violet-100 transition-colors"
          >
            Book Free Trial
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f172a] text-white text-xs font-semibold hover:bg-slate-800 transition-colors"
          >
            Studio Login
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <button
          onClick={() => setOpen(!open)}
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
          aria-label="Toggle Menu"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {PUBLIC_LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="block px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              {l.label}
            </Link>
          ))}
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/login"
              onClick={() => setOpen(false)}
              className="text-center px-4 py-2.5 rounded-xl bg-[#0f172a] text-white text-sm font-semibold"
            >
              Owner / Staff Login
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="bg-[#0f172a] text-slate-300 mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2">
          <div className="flex items-center gap-2.5 text-white font-bold text-lg">
            <Sparkles className="h-5 w-5 text-violet-400" />
            Sparkle Dance Studio, Nelamangala
          </div>
          <p className="text-sm text-slate-400 mt-3 max-w-md leading-relaxed">
            A modern academy dedicated to classical precision, contemporary artistry,
            and structured dance education for youth and adults.
          </p>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white mb-3">
            Explore
          </p>
          <div className="space-y-2 text-xs">
            <Link href="/about" className="block hover:text-white">About Us & Testimonials</Link>
            <Link href="/courses" className="block hover:text-white">Dance Courses</Link>
            <Link href="/team" className="block hover:text-white">Faculty & Instructors</Link>
            <Link href="/schedule" className="block hover:text-white">Class Timetable</Link>
          </div>
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-white mb-3">
            Connect
          </p>
          <div className="space-y-2 text-xs">
            <Link href="/showcase" className="block hover:text-white">Studio Gallery</Link>
            <Link href="/events-public" className="block hover:text-white">Events & Showcases</Link>
            <Link href="/contact" className="block hover:text-white">Free Trial Registration</Link>
            <Link href="/login" className="block text-violet-400 hover:text-violet-300 font-semibold">
              Owner / Staff Portal →
            </Link>
          </div>
        </div>
      </div>
      <div className="border-t border-slate-800 py-5 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Sparkle Dance Studio, Nelamangala — Studio Management Platform. All rights reserved.
      </div>
    </footer>
  );
}
