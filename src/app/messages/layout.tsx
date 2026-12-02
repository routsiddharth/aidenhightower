import type { Metadata } from "next";
import { Suspense } from "react";
import { requireViewer } from "@/lib/viewer";
import { listThreads } from "./data";
import { ThreadList } from "./thread-list";
import { Shell } from "./shell";

export const metadata: Metadata = { title: "Messages" };

export default function MessagesLayout({ children }: LayoutProps<"/messages">) {
  return (
    <div className="page pt-8">
      <h1 className="text-4xl">Messages</h1>
      <Suspense fallback={<div className="card mt-5 h-[70vh] animate-pulse" />}>
        <Shell list={<List />}>{children}</Shell>
      </Suspense>
    </div>
  );
}

async function List() {
  const viewer = await requireViewer("/messages");
  const threads = await listThreads(viewer);
  return <ThreadList threads={threads} viewerId={viewer.id} mode={viewer.mode} />;
}
