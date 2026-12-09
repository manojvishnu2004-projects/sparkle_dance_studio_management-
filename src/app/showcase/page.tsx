"use client";

import React, { useEffect, useState } from "react";
import { PublicFooter, PublicNavbar } from "@/components/PublicChrome";
import { Card } from "@/components/ui";

interface PublicMedia {
  id: string;
  title: string;
  caption?: string | null;
  mediaType: "IMAGE" | "VIDEO";
  fileUrl: string;
  album?: { title: string } | null;
}

export default function PublicShowcasePage() {
  const [media, setMedia] = useState<PublicMedia[]>([]);

  useEffect(() => {
    fetch("/api/public")
      .then((r) => r.json())
      .then((d) => setMedia(d.media || []));
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 w-full">
        <div className="mb-10">
          <h1 className="text-3xl font-bold text-slate-900 font-[family-name:var(--font-display)]">
            Studio Gallery & Stage Moments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Curated photography and performance reels published directly from our studio gallery.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {media.map((m) => (
            <Card key={m.id} className="overflow-hidden">
              <div className="aspect-[16/10] bg-slate-900">
                {m.mediaType === "VIDEO" ? (
                  <video src={m.fileUrl} controls className="w-full h-full object-cover" />
                ) : (
                  <img src={m.fileUrl} alt={m.title} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="p-4">
                <h2 className="text-sm font-bold text-slate-900">{m.title}</h2>
                {m.caption && <p className="text-xs text-slate-500 mt-1">{m.caption}</p>}
                {m.album && (
                  <p className="text-[11px] font-semibold text-violet-700 mt-2">
                    Album: {m.album.title}
                  </p>
                )}
              </div>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
