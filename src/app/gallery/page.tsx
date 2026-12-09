"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Upload,
  FolderPlus,
  Globe,
  Trash2,
  Eye,
  Film,
  Image as ImageIcon,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  Card,
  ConfirmDialog,
  Modal,
  PageHeader,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  labelCls,
} from "@/components/ui";
import { useToast } from "@/components/ToastProvider";
import { formatDate } from "@/lib/utils";

interface AlbumItem {
  id: string;
  title: string;
  description?: string | null;
  _count: { mediaItems: number };
}

interface MediaRow {
  id: string;
  title: string;
  caption?: string | null;
  mediaType: "IMAGE" | "VIDEO";
  fileUrl: string;
  capturedDate: string;
  showOnPublicSite: boolean;
  album?: { id: string; title: string } | null;
  event?: { id: string; title: string } | null;
  batch?: { id: string; name: string } | null;
}

export default function GalleryPage() {
  const { toast } = useToast();
  const [albums, setAlbums] = useState<AlbumItem[]>([]);
  const [media, setMedia] = useState<MediaRow[]>([]);
  const [events, setEvents] = useState<{ id: string; title: string }[]>([]);
  const [batches, setBatches] = useState<{ id: string; name: string }[]>([]);
  const [selectedAlbum, setSelectedAlbum] = useState("ALL");

  const [uploadOpen, setUploadOpen] = useState(false);
  const [albumOpen, setAlbumOpen] = useState(false);
  const [previewItem, setPreviewItem] = useState<MediaRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<MediaRow | null>(null);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [mediaForm, setMediaForm] = useState({
    title: "",
    caption: "",
    albumId: "",
    eventId: "",
    batchId: "",
    showOnPublicSite: true,
    fileUrl: "",
    fileName: "",
    mimeType: "",
    fileSize: 0,
    mediaType: "IMAGE" as "IMAGE" | "VIDEO",
  });

  const [albumForm, setAlbumForm] = useState({
    title: "",
    description: "",
    eventId: "",
    batchId: "",
  });

  const loadData = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedAlbum !== "ALL") params.set("albumId", selectedAlbum);
    const [gRes, eRes, bRes] = await Promise.all([
      fetch(`/api/gallery?${params.toString()}`),
      fetch("/api/events"),
      fetch("/api/batches"),
    ]);
    if (gRes.ok) {
      const g = await gRes.json();
      setAlbums(g.albums || []);
      setMedia(g.media || []);
    }
    if (eRes.ok) {
      const e = await eRes.json();
      setEvents(e.events || []);
    }
    if (bRes.ok) {
      const b = await bRes.json();
      setBatches(b.batches || []);
    }
  }, [selectedAlbum]);

  useEffect(() => {
    const t = setTimeout(() => {
      void loadData();
    }, 0);
    return () => clearTimeout(t);
  }, [loadData]);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("file", file);
    fd.append("folder", "gallery");
    const res = await fetch("/api/upload", { method: "POST", body: fd });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) {
      toast({ title: "Upload failed", description: data.error, type: "error" });
      return;
    }
    setMediaForm((prev) => ({
      ...prev,
      title: prev.title || file.name.replace(/\.[^.]+$/, ""),
      fileUrl: data.fileUrl,
      fileName: data.fileName,
      mimeType: data.mimeType,
      fileSize: data.fileSize,
      mediaType: data.mediaType,
    }));
    toast({ title: "File uploaded and ready to save" });
  }

  async function saveMedia(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(mediaForm),
    });
    const data = await res.json();
    setSaving(false);
    if (!res.ok) {
      toast({ title: "Failed to save", description: data.error, type: "error" });
      return;
    }
    toast({ title: "Media added to gallery" });
    setUploadOpen(false);
    loadData();
  }

  async function saveAlbum(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await fetch("/api/gallery", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind: "album", ...albumForm }),
    });
    setSaving(false);
    if (res.ok) {
      toast({ title: "Album created" });
      setAlbumOpen(false);
      setAlbumForm({ title: "", description: "", eventId: "", batchId: "" });
      loadData();
    }
  }

  async function togglePublic(item: MediaRow) {
    const res = await fetch(`/api/gallery/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ showOnPublicSite: !item.showOnPublicSite }),
    });
    if (res.ok) {
      toast({
        title: !item.showOnPublicSite
          ? "Published to Public Website"
          : "Removed from Public Website",
      });
      loadData();
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    const res = await fetch(`/api/gallery/${deleteTarget.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      toast({ title: "Media deleted" });
      setDeleteTarget(null);
      loadData();
    }
  }

  return (
    <AppShell>
      <PageHeader
        title="Gallery & Media Management"
        subtitle="Organize studio photos and videos into albums, tag by event or batch, and curate the public website showcase."
        actions={
          <>
            <button onClick={() => setAlbumOpen(true)} className={btnSecondaryCls}>
              <FolderPlus className="h-4 w-4" />
              New Album
            </button>
            <button onClick={() => setUploadOpen(true)} className={btnPrimaryCls}>
              <Plus className="h-4 w-4" />
              Upload Media
            </button>
          </>
        }
      />

      {/* Album Filter Pills */}
      <div className="flex flex-wrap gap-2 mb-6">
        <button
          onClick={() => setSelectedAlbum("ALL")}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
            selectedAlbum === "ALL"
              ? "bg-slate-900 text-white"
              : "bg-white border border-slate-200 text-slate-600"
          }`}
        >
          All Media ({media.length})
        </button>
        {albums.map((a) => (
          <button
            key={a.id}
            onClick={() => setSelectedAlbum(a.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              selectedAlbum === a.id
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200 text-slate-600"
            }`}
          >
            {a.title} ({a._count.mediaItems})
          </button>
        ))}
      </div>

      {/* Media Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {media.map((m) => (
          <Card key={m.id} className="overflow-hidden flex flex-col group">
            <div
              className="relative h-52 bg-slate-900 cursor-pointer overflow-hidden"
              onClick={() => setPreviewItem(m)}
            >
              {m.mediaType === "VIDEO" ? (
                <video
                  src={m.fileUrl}
                  className="w-full h-full object-cover opacity-90"
                />
              ) : (
                <img
                  src={m.fileUrl}
                  alt={m.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              )}
              <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-950/70 text-white text-[10px] font-semibold">
                {m.mediaType === "VIDEO" ? (
                  <Film className="h-3 w-3" />
                ) : (
                  <ImageIcon className="h-3 w-3" />
                )}
                {m.mediaType}
              </span>
              {m.showOnPublicSite && (
                <span className="absolute top-3 right-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-semibold">
                  <Globe className="h-3 w-3" /> Public
                </span>
              )}
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{m.title}</h3>
                {m.caption && <p className="text-xs text-slate-500 mt-1">{m.caption}</p>}
                <p className="text-[11px] text-slate-400 mt-2">
                  {formatDate(m.capturedDate)}
                  {m.album ? ` • ${m.album.title}` : ""}
                  {m.batch ? ` • ${m.batch.name}` : ""}
                </p>
              </div>

              <div className="flex items-center justify-between pt-3 mt-3 border-t border-slate-100">
                <button
                  onClick={() => togglePublic(m)}
                  className={`text-xs font-semibold cursor-pointer ${
                    m.showOnPublicSite ? "text-emerald-700" : "text-slate-500 hover:text-violet-700"
                  }`}
                >
                  {m.showOnPublicSite ? "Shown on Website" : "Publish to Website"}
                </button>
                <div className="flex gap-1">
                  <button
                    onClick={() => setPreviewItem(m)}
                    className="p-1.5 text-slate-500 hover:text-violet-700 cursor-pointer"
                    title="Preview"
                  >
                    <Eye className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => setDeleteTarget(m)}
                    className="p-1.5 text-slate-500 hover:text-rose-700 cursor-pointer"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Upload Media Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="Upload Studio Photo or Video"
      >
        <form onSubmit={saveMedia} className="space-y-4">
          <div className="p-5 rounded-2xl border-2 border-dashed border-slate-200 text-center bg-slate-50">
            <Upload className="h-7 w-7 text-violet-600 mx-auto mb-2" />
            <p className="text-xs text-slate-600 mb-3">
              Images (PNG, JPG, WebP up to 10MB) or Videos (MP4, WebM up to 50MB)
            </p>
            <label className={btnSecondaryCls}>
              {uploading ? "Uploading..." : "Choose File"}
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleFileSelect}
                className="hidden"
              />
            </label>
            {mediaForm.fileUrl && (
              <p className="text-xs text-emerald-700 font-semibold mt-2">
                Uploaded: {mediaForm.fileName}
              </p>
            )}
          </div>

          <div>
            <label className={labelCls}>Title *</label>
            <input
              required
              value={mediaForm.title}
              onChange={(e) => setMediaForm({ ...mediaForm, title: e.target.value })}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>Caption / Description</label>
            <input
              value={mediaForm.caption}
              onChange={(e) => setMediaForm({ ...mediaForm, caption: e.target.value })}
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className={labelCls}>Album</label>
              <select
                value={mediaForm.albumId}
                onChange={(e) => setMediaForm({ ...mediaForm, albumId: e.target.value })}
                className={inputCls}
              >
                <option value="">None</option>
                {albums.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Event</label>
              <select
                value={mediaForm.eventId}
                onChange={(e) => setMediaForm({ ...mediaForm, eventId: e.target.value })}
                className={inputCls}
              >
                <option value="">None</option>
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Batch</label>
              <select
                value={mediaForm.batchId}
                onChange={(e) => setMediaForm({ ...mediaForm, batchId: e.target.value })}
                className={inputCls}
              >
                <option value="">None</option>
                {batches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={mediaForm.showOnPublicSite}
              onChange={(e) =>
                setMediaForm({ ...mediaForm, showOnPublicSite: e.target.checked })
              }
              className="rounded border-slate-300 text-violet-600"
            />
            Feature on Public Studio Website Gallery
          </label>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button type="button" onClick={() => setUploadOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !mediaForm.fileUrl}
              className={btnPrimaryCls}
            >
              {saving ? "Saving..." : "Save Media"}
            </button>
          </div>
        </form>
      </Modal>

      {/* New Album Modal */}
      <Modal
        open={albumOpen}
        onClose={() => setAlbumOpen(false)}
        title="Create Gallery Album"
        maxWidth="max-w-md"
      >
        <form onSubmit={saveAlbum} className="space-y-4">
          <div>
            <label className={labelCls}>Album Title *</label>
            <input
              required
              value={albumForm.title}
              onChange={(e) => setAlbumForm({ ...albumForm, title: e.target.value })}
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Description</label>
            <textarea
              rows={2}
              value={albumForm.description}
              onChange={(e) => setAlbumForm({ ...albumForm, description: e.target.value })}
              className={inputCls}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAlbumOpen(false)} className={btnSecondaryCls}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className={btnPrimaryCls}>
              Create Album
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewItem)}
        onClose={() => setPreviewItem(null)}
        title={previewItem?.title || "Media Preview"}
        subtitle={previewItem?.caption || ""}
        maxWidth="max-w-3xl"
      >
        {previewItem && (
          <div className="rounded-xl overflow-hidden bg-slate-950">
            {previewItem.mediaType === "VIDEO" ? (
              <video src={previewItem.fileUrl} controls className="w-full max-h-[65vh]" />
            ) : (
              <img
                src={previewItem.fileUrl}
                alt={previewItem.title}
                className="w-full max-h-[65vh] object-contain mx-auto"
              />
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        title="Delete Media?"
        message={`Delete "${deleteTarget?.title}" permanently?`}
        confirmLabel="Delete"
      />
    </AppShell>
  );
}
