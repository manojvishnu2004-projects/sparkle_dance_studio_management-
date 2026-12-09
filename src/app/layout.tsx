import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ToastProvider";

export const metadata: Metadata = {
  title: "Sparkle Dance Studio, Nelamangala — Studio Management Platform",
  description:
    "Modern operational management platform for Sparkle Dance Studio, Nelamangala: students, instructors, batches, attendance, timetables, enquiries, events, progress & analytics.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-slate-50 text-slate-900 font-sans selection:bg-violet-100 selection:text-violet-900">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
