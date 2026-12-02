"use client";

import { createClient } from "./supabase/client";

/** Downscale in the browser so 40MB camera files upload quickly. */
async function shrink(file: File, maxEdge: number): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), "image/jpeg", 0.88),
    );
  } catch {
    return file;
  }
}

export async function uploadImage(file: File, folder: "portfolio" | "avatars", maxEdge = 2400) {
  const supabase = createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) throw new Error("Please log in again.");
  const blob = await shrink(file, maxEdge);
  const path = `${auth.user.id}/${folder}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage.from("images").upload(path, blob, { contentType: "image/jpeg", upsert: false });
  if (error) throw new Error(error.message);
  return { path, url: supabase.storage.from("images").getPublicUrl(path).data.publicUrl };
}
