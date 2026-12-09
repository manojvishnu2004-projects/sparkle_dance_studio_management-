"use client";

import React, { useEffect, useState } from "react";
import {
  Save,
  Shield,
  Users,
  Bell,
  History,
  Database,
  Plus,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  ConfirmDialog,
  Modal,
  PageHeader,
  StatusBadge,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { formatDate } from "@/lib/utils";

interface StudioSettingsData {
  studioName: string;
  tagline: string;
  email: string;
  phone: string;
  address: string;
  hours: string;
  allowInstructorViewParentContact: boolean;
  allowInstructorEditPastAttendance: boolean;
  allowInstructorManageEvents: boolean;
  whatsappEnabled: boolean;
  whatsappWebhookUrl: string;
  emailNotificationsEnabled: boolean;
  smtpHost: string;
  smsEnabled: boolean;
  smsProvider: string;
}

interface UserRow {
  id: string;
  email: string;
  name: string;
  role: string;
  isActive: boolean;
  lastLoginAt?: string | null;
}

interface AuditRow {
  id: string;
  actorName: string;
  action: string;
  entityType: string;
  entityLabel: string;
  details?: string | null;
  createdAt: string;
}

export default function SettingsPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState<"studio" | "permissions" | "users" | "integrations" | "audit">("studio");
  const [settings, setSettings] = useState<StudioSettingsData | null>(null);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [logs, setLogs] = useState<AuditRow[]>([]);
  const [demoCounts, setDemoCounts] = useState({
    demoStudents: 0,
    realStudents: 0,
    demoInstructors: 0,
    demoBatches: 0,
    demoEnquiries: 0,
  });
  const [saving, setSaving] = useState(false);
  const [clearDemoOpen, setClearDemoOpen] = useState(false);

  const [newUserOpen, setNewUserOpen] = useState(false);
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "INSTRUCTOR",
  });

  async function loadAll() {
    const [sRes, uRes] = await Promise.all([
      fetch("/api/settings"),
      fetch("/api/users"),
    ]);
    if (sRes.ok) {
      const sd = await sRes.json();
      setSettings({
        ...sd.settings,
        whatsappWebhookUrl: sd.settings?.whatsappWebhookUrl || "",
        smtpHost: sd.settings?.smtpHost || "",
        smsProvider: sd.settings?.smsProvider || "",
      });
      setLogs(sd.activityLogs || []);
      setDemoCounts(sd.demoCounts || {});
    }
    if (uRes.ok) {
      const ud = await uRes.json();
      setUsers(ud.users || []);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => {
      void loadAll();
    }, 0);
    return () => clearTimeout(t);
  }, []);

  async function saveSettings(e?: React.FormEvent) {
    if (e) e.preventDefault();
    if (!settings) return;
    setSaving(true);
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSaving(false);
    if (res.ok) {
      toast({ title: "Settings Saved" });
      loadAll();
    } else {
      toast({ title: "Failed to save settings", type: "error" });
    }
  }

  async function createUser(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(userForm),
    });
    const data = await res.json();
    if (!res.ok) {
      toast({ title: "Failed", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Account Created", description: data.user.email });
    setNewUserOpen(false);
    setUserForm({ name: "", email: "", password: "", role: "INSTRUCTOR" });
    loadAll();
  }

  async function toggleUserActive(u: UserRow) {
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    if (res.ok) {
      toast({ title: "Account updated" });
      loadAll();
    } else {
      const d = await res.json();
      toast({ title: "Error", description: d.error, type: "error" });
    }
  }

  async function clearDemoData() {
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "clear_demo_data" }),
    });
    if (res.ok) {
      toast({ title: "Demo data cleared", description: "Real studio records were preserved." });
      setClearDemoOpen(false);
      loadAll();
    }
  }

  if (!settings) {
    return (
      <AppShell>
        <div className="p-12 text-center text-slate-400">Loading studio settings...</div>
      </AppShell>
    );
  }

  return (
    <AppShell>
      <PageHeader
        title="Studio Settings, Roles & Security"
        subtitle="Configure studio profile, instructor permissions, user accounts, optional messaging providers & activity logs."
      />

      <div className="flex flex-wrap gap-2 mb-6">
        {[
          { key: "studio", label: "Studio & Demo Data", icon: Database },
          { key: "permissions", label: "Role Permissions", icon: Shield },
          { key: "users", label: "User Accounts", icon: Users },
          { key: "integrations", label: "Notification Channels", icon: Bell },
          { key: "audit", label: "Activity Logs", icon: History },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition-colors ${
                tab === t.key
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "studio" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="lg:col-span-2 p-6">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Studio Profile (Synced with Public Website)
            </h3>
            <form onSubmit={saveSettings} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Studio Name</label>
                  <input
                    value={settings.studioName}
                    onChange={(e) =>
                      setSettings({ ...settings, studioName: e.target.value })
                    }
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Public Email</label>
                  <input
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Phone Number</label>
                  <input
                    value={settings.phone}
                    onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                    className={inputCls}
                  />
                </div>
                <div>
                  <label className={labelCls}>Studio Hours</label>
                  <input
                    value={settings.hours}
                    onChange={(e) => setSettings({ ...settings, hours: e.target.value })}
                    className={inputCls}
                  />
                </div>
              </div>
              <div>
                <label className={labelCls}>Tagline</label>
                <input
                  value={settings.tagline}
                  onChange={(e) => setSettings({ ...settings, tagline: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div>
                <label className={labelCls}>Studio Address</label>
                <input
                  value={settings.address}
                  onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                  className={inputCls}
                />
              </div>
              <div className="flex justify-end pt-2">
                <button type="submit" disabled={saving} className={btnPrimaryCls}>
                  <Save className="h-4 w-4" />
                  {saving ? "Saving..." : "Save Studio Profile"}
                </button>
              </div>
            </form>
          </Card>

          <Card className="p-6 space-y-4 h-fit">
            <h3 className="text-base font-bold text-slate-900">
              Demo vs Studio Records
            </h3>
            <p className="text-xs text-slate-500 leading-relaxed">
              Demonstration records are clearly tagged so you can test every feature and clear them safely without touching real student records.
            </p>
            <div className="space-y-2 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
              <div className="flex justify-between">
                <span>Real Studio Students</span>
                <strong>{demoCounts.realStudents}</strong>
              </div>
              <div className="flex justify-between">
                <span>Demo Students</span>
                <strong>{demoCounts.demoStudents}</strong>
              </div>
              <div className="flex justify-between">
                <span>Demo Instructors</span>
                <strong>{demoCounts.demoInstructors}</strong>
              </div>
              <div className="flex justify-between">
                <span>Demo Batches</span>
                <strong>{demoCounts.demoBatches}</strong>
              </div>
              <div className="flex justify-between">
                <span>Demo Enquiries</span>
                <strong>{demoCounts.demoEnquiries}</strong>
              </div>
            </div>
            <button
              onClick={() => setClearDemoOpen(true)}
              className={`${btnSecondaryCls} w-full text-rose-600 hover:bg-rose-50`}
            >
              <Trash2 className="h-4 w-4" />
              Clear All Demo Records
            </button>
          </Card>
        </div>
      )}

      {tab === "permissions" && (
        <Card className="p-6 max-w-2xl space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Instructor Role Permissions
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Control what confidential student data and actions instructors may access.
            </p>
          </div>

          {[
            {
              key: "allowInstructorViewParentContact" as const,
              title: "Allow Instructors to View Parent Contact & Addresses",
              desc: "When disabled, parent phone numbers, emails, and residential addresses are masked for instructor logins.",
            },
            {
              key: "allowInstructorEditPastAttendance" as const,
              title: "Allow Instructors to Edit Past Attendance Records",
              desc: "When disabled, instructors can only mark attendance for today's classes.",
            },
            {
              key: "allowInstructorManageEvents" as const,
              title: "Allow Instructors to Create & Update Studio Events",
              desc: "Grants instructors permission to schedule workshops or update competition results.",
            },
          ].map((perm) => (
            <label
              key={perm.key}
              className="flex items-start justify-between gap-4 p-4 rounded-xl border border-slate-200 cursor-pointer hover:bg-slate-50"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">{perm.title}</p>
                <p className="text-xs text-slate-500 mt-0.5">{perm.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={settings[perm.key]}
                onChange={(e) =>
                  setSettings({ ...settings, [perm.key]: e.target.checked })
                }
                className="h-5 w-5 rounded border-slate-300 text-violet-600 mt-0.5"
              />
            </label>
          ))}

          <div className="flex justify-end">
            <button onClick={() => saveSettings()} disabled={saving} className={btnPrimaryCls}>
              <Save className="h-4 w-4" />
              Save Permissions
            </button>
          </div>
        </Card>
      )}

      {tab === "users" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button onClick={() => setNewUserOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              Create User Account
            </button>
          </div>
          <Card className="overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Last Login</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="py-3 px-4 font-semibold text-slate-900">{u.name}</td>
                    <td className="py-3 px-4 text-slate-600">{u.email}</td>
                    <td className="py-3 px-4 text-xs font-bold text-violet-700">{u.role}</td>
                    <td className="py-3 px-4">
                      <StatusBadge status={u.isActive ? "ACTIVE" : "INACTIVE"} />
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500">
                      {formatDate(u.lastLoginAt)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => toggleUserActive(u)}
                        className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                      >
                        {u.isActive ? "Disable" : "Enable"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {tab === "integrations" && (
        <Card className="p-6 max-w-2xl space-y-5">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Optional Messaging Integrations
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Optional WhatsApp, Email, and SMS providers for broadcasting announcements. Core studio management works without these.
            </p>
          </div>
          <div className="space-y-4">
            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <label className="flex items-center justify-between text-sm font-semibold">
                <span>WhatsApp Business Webhook</span>
                <input
                  type="checkbox"
                  checked={settings.whatsappEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, whatsappEnabled: e.target.checked })
                  }
                />
              </label>
              <input
                value={settings.whatsappWebhookUrl}
                onChange={(e) =>
                  setSettings({ ...settings, whatsappWebhookUrl: e.target.value })
                }
                placeholder="https://api.provider.com/whatsapp/webhook"
                className={inputCls}
              />
            </div>

            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <label className="flex items-center justify-between text-sm font-semibold">
                <span>Email / SMTP Provider</span>
                <input
                  type="checkbox"
                  checked={settings.emailNotificationsEnabled}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      emailNotificationsEnabled: e.target.checked,
                    })
                  }
                />
              </label>
              <input
                value={settings.smtpHost}
                onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
                placeholder="smtp.sendgrid.net"
                className={inputCls}
              />
            </div>

            <div className="p-4 rounded-xl border border-slate-200 space-y-3">
              <label className="flex items-center justify-between text-sm font-semibold">
                <span>SMS Gateway</span>
                <input
                  type="checkbox"
                  checked={settings.smsEnabled}
                  onChange={(e) =>
                    setSettings({ ...settings, smsEnabled: e.target.checked })
                  }
                />
              </label>
              <input
                value={settings.smsProvider}
                onChange={(e) =>
                  setSettings({ ...settings, smsProvider: e.target.value })
                }
                placeholder="Twilio / MessageBird"
                className={inputCls}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button onClick={() => saveSettings()} disabled={saving} className={btnPrimaryCls}>
              <Save className="h-4 w-4" />
              Save Integration Config
            </button>
          </div>
        </Card>
      )}

      {tab === "audit" && (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Entity</th>
                  <th className="py-3 px-4">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {logs.map((l) => (
                  <tr key={l.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(l.createdAt).toLocaleString()}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800">
                      {l.actorName}
                    </td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                        {l.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      {l.entityLabel}
                    </td>
                    <td className="py-3 px-4 text-slate-600">{l.details || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        open={newUserOpen}
        onClose={() => setNewUserOpen(false)}
        title="Create Studio User Account"
        maxWidth="max-w-md"
      >
        <form onSubmit={createUser} className="space-y-4">
          <div>
            <label className={labelCls}>Full Name *</label>
            <input
              required
              value={userForm.name}
              onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Email *</label>
            <input
              type="email"
              required
              value={userForm.email}
              onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Password (min 8 chars) *</label>
            <input
              type="password"
              required
              minLength={8}
              value={userForm.password}
              onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Role</label>
            <select
              value={userForm.role}
              onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
              className={inputCls}
            >
              <option value="OWNER">Owner / Admin</option>
              <option value="INSTRUCTOR">Instructor</option>
              <option value="PARENT_STUDENT">Parent / Student</option>
            </select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewUserOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" className={btnPrimaryCls}>
              Create User
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={clearDemoOpen}
        onClose={() => setClearDemoOpen(false)}
        onConfirm={clearDemoData}
        title="Clear All Demonstration Data?"
        message="This will remove all seeded demonstration students, instructors, batches, attendance, events, and media tagged isDemo=true. All real studio records you created will remain untouched."
        confirmLabel="Clear Demo Records"
      />
    </AppShell>
  );
}
