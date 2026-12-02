"use client";

import { useSelectedLayoutSegment } from "next/navigation";

/** Two panes on desktop; on phones, show the list OR the open conversation. */
export function Shell({ list, children }: { list: React.ReactNode; children: React.ReactNode }) {
  const open = useSelectedLayoutSegment() !== null;
  return (
    <div className="card mt-5 grid h-[calc(100vh-15rem)] min-h-[32rem] md:grid-cols-[300px_1fr]">
      <div className={`${open ? "hidden md:block" : ""} min-h-0 overflow-y-auto border-rule md:border-r scroll-quiet`}>{list}</div>
      <div className={`${open ? "" : "hidden md:flex"} flex min-h-0 flex-col`}>{children}</div>
    </div>
  );
}
