import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { requireViewer } from "@/lib/viewer";
import { EditProfileForm } from "./form";

export const metadata: Metadata = { title: "Edit profile" };

export default function EditProfilePage() {
  return (
    <div className="page max-w-lg pt-8">
      <Link href="/profile" className="eyebrow hover:text-ink">
        ← Your profile
      </Link>
      <h1 className="mb-6 mt-2 text-4xl">Edit profile</h1>
      <Suspense fallback={null}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const viewer = await requireViewer("/profile/edit");
  return <EditProfileForm name={viewer.profile.full_name} city={viewer.profile.city} avatar={viewer.profile.avatar_url} />;
}
