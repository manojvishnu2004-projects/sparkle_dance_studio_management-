import { NextResponse } from "next/server";
import { requireApiSession } from "@/lib/auth";
import { saveUploadedFile } from "@/lib/storage";

export async function POST(req: Request) {
  const auth = await requireApiSession(["OWNER", "INSTRUCTOR"]);
  if (auth.error) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const folder = (formData.get("folder") as string) || "gallery";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided." }, { status: 400 });
    }

    const allowedFolders = ["students", "instructors", "events", "gallery"] as const;
    const safeFolder = allowedFolders.includes(folder as (typeof allowedFolders)[number])
      ? (folder as (typeof allowedFolders)[number])
      : "gallery";

    const stored = await saveUploadedFile(file, safeFolder);
    return NextResponse.json(stored, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
