"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserCheck,
  Layers,
  ClipboardCheck,
  CalendarDays,
  UserPlus,
  Trophy,
  TrendingUp,
  Megaphone,
  Images,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Globe,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui";

interface UserSession {
  userId: string;
  email: string;
  name: string;
  role: "OWNER" | "INSTRUCTOR" | "PARENT_STUDENT";
}

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: ("OWNER" | "INSTRUCTOR")[];
  children?: { label: string; href: string }[];
}

const NAV_ITEMS: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    label: "Students",
    href: "/students",
    icon: Users,
    children: [
      { label: "Overview", href: "/students" },
      { label: "All Students", href: "/students/all" },
      { label: "Add New Student", href: "/students/new" },
      { label: "Active Students", href: "/students/active" },
      { label: "Inactive Students", href: "/students/inactive" },
      { label: "Archived Students", href: "/students/archived" },
    ],
  },
  { label: "Instructors", href: "/instructors", icon: UserCheck },
  { label: "Batches", href: "/batches", icon: Layers },
  { label: "Attendance", href: "/attendance", icon: ClipboardCheck },
  { label: "Timetable", href: "/timetable", icon: CalendarDays },
  { label: "Enquiries", href: "/enquiries", icon: UserPlus, roles: ["OWNER"] },
  { label: "Events", href: "/events", icon: Trophy },
  { label: "Progress", href: "/progress", icon: TrendingUp },
  { label: "Announcements", href: "/announcements", icon: Megaphone },
  { label: "Gallery", href: "/gallery", icon: Images },
  { label: "Reports", href: "/reports", icon: BarChart3, roles: ["OWNER"] },
  { label: "Settings & Logs", href: "/settings", icon: Settings, roles: ["OWNER"] },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<UserSession | null>(null);
  const [studioName, setStudioName] = useState("Sparkle Dance Studio, Nelamangala");
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) setUser(data.user);
        if (data?.settings?.studioName) setStudioName(data.settings.studioName);
      })
      .catch(() => {});
  }, []);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const visibleNav = NAV_ITEMS.filter(
    (item) =>
      !item.roles ||
      !user ||
      item.roles.includes(user.role as "OWNER" | "INSTRUCTOR")
  );

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0f172a] text-slate-200 select-none">
      {/* Brand */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800/80">
        <Link href="/dashboard" className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center shadow-lg shadow-violet-500/25">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-white tracking-tight font-[family-name:var(--font-display)] leading-tight">
              Sparkle Dance Studio
            </p>
            <p className="text-[11px] text-slate-400 truncate max-w-[155px]">
              {studioName}
            </p>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href ||
            (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));

          return (
            <div key={item.href}>
              <Link
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all",
                  active
                    ? "bg-gradient-to-r from-violet-600/90 to-blue-600/90 text-white shadow-md shadow-violet-950/30"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/70"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.children && (
                  <ChevronRight
                    className={cn(
                      "h-3.5 w-3.5 transition-transform",
                      active && "rotate-90"
                    )}
                  />
                )}
              </Link>

              {item.children && active && (
                <div className="mt-1 ml-6 pl-3 border-l border-slate-800 space-y-0.5">
                  {item.children.map((sub) => {
                    const subActive = pathname === sub.href;
                    return (
                      <Link
                        key={sub.href}
                        href={sub.href}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          "block px-3 py-1.5 rounded-lg text-xs font-medium transition-colors",
                          subActive
                            ? "text-violet-300 bg-slate-800/80"
                            : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/40"
                        )}
                      >
                        {sub.label}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Public Website shortcut & User footer */}
      <div className="p-3 border-t border-slate-800/80 space-y-2">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800/70 transition-colors"
        >
          <Globe className="h-4 w-4 text-blue-400" />
          <span>View Public Studio Website</span>
        </Link>

        {user && (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-900/90 border border-slate-800 px-3 py-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={user.name} size="sm" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {user.name}
                </p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-violet-400">
                  {user.role.replace("_", " ")}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-30 bg-white/85 backdrop-blur-md border-b border-slate-200/80 px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-100"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-slate-500">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Operational Studio Control Center</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/students/new"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-violet-50 text-violet-700 hover:bg-violet-100 px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              + New Student
            </Link>
            <Link
              href="/attendance"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 px-3 py-1.5 text-xs font-semibold transition-colors"
            >
              Mark Attendance
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
