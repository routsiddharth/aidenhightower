"use client";

import { useRef, useState, useTransition } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, rectSortingStrategy, sortableKeyboardCoordinates, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { addPortfolioItems, deletePortfolioItem, reorderPortfolio, updatePortfolioItem } from "@/app/actions/photographer";
import { uploadImage } from "@/lib/upload";
import type { PortfolioItem } from "@/lib/queries";

export function PortfolioEditor({ initial, specialties }: { initial: PortfolioItem[]; specialties: string[] }) {
  const [items, setItems] = useState(initial);
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  // Server re-renders after an upload/delete hand us fresh rows; adopt them.
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setItems(initial);
  }

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function upload(files: FileList | File[]) {
    const list = [...files].filter((f) => f.type.startsWith("image/"));
    if (!list.length) return;
    setError(null);
    setUploading({ done: 0, total: list.length });
    const paths: string[] = [];
    for (const f of list) {
      try {
        paths.push((await uploadImage(f, "portfolio")).path);
      } catch (e) {
        setError(`${f.name}: ${e instanceof Error ? e.message : "upload failed"}`);
      }
      setUploading((u) => u && { ...u, done: u.done + 1 });
    }
    await addPortfolioItems(paths);
    setUploading(null);
  }

  function onDragEnd(e: DragEndEvent) {
    if (!e.over || e.active.id === e.over.id) return;
    const from = items.findIndex((i) => i.id === e.active.id);
    const to = items.findIndex((i) => i.id === e.over!.id);
    const next = arrayMove(items, from, to);
    setItems(next);
    startTransition(() => reorderPortfolio(next.map((i) => i.id)));
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          upload(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center border border-dashed px-6 py-10 text-center transition-colors ${
          dragOver ? "border-ink bg-sheet" : "border-rule"
        }`}
      >
        <p className="text-xl">{uploading ? `Uploading ${uploading.done} of ${uploading.total}…` : "Drop photographs here"}</p>
        <p className="mt-1 text-sm italic text-muted">JPEG, PNG or WebP. Large files are resized for the web automatically.</p>
        <button type="button" className="btn btn-outline mt-4" onClick={() => input.current?.click()} disabled={Boolean(uploading)}>
          Choose files
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) upload(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="mt-2 text-sm text-rust">{error}</p>}

      {items.length > 0 && (
        <p className="mt-6 text-sm italic text-muted">Drag to reorder. The first photograph is shown large at the top of your page.</p>
      )}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
          <ol className="mt-3 grid grid-cols-2 gap-4 md:grid-cols-3">
            {items.map((item, i) => (
              <Tile
                key={item.id}
                item={item}
                n={i + 1}
                specialties={specialties}
                onChange={(patch) => {
                  setItems((cur) => cur.map((x) => (x.id === item.id ? { ...x, ...patch } : x)));
                  startTransition(() => updatePortfolioItem(item.id, patch));
                }}
                onDelete={() => {
                  setItems((cur) => cur.filter((x) => x.id !== item.id));
                  startTransition(() => deletePortfolioItem(item.id));
                }}
              />
            ))}
          </ol>
        </SortableContext>
      </DndContext>
    </div>
  );
}

function Tile({
  item,
  n,
  specialties,
  onChange,
  onDelete,
}: {
  item: PortfolioItem;
  n: number;
  specialties: string[];
  onChange: (patch: { caption?: string; category?: string | null }) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [caption, setCaption] = useState(item.caption);

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card flex flex-col ${isDragging ? "z-10 shadow-lg" : ""} ${n === 1 ? "outline outline-1 outline-ink" : ""}`}
    >
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="relative block aspect-[4/3] cursor-grab touch-none overflow-hidden active:cursor-grabbing"
        aria-label={`Photograph ${n}. Press space to pick up and use arrow keys to move.`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={item.image_url} alt={item.caption} className="h-full w-full object-cover" draggable={false} />
        <span className="absolute left-2 top-2 bg-paper/90 px-1.5 text-xs tabular-nums">{String(n).padStart(2, "0")}{n === 1 ? " · Lead" : ""}</span>
      </button>
      <div className="space-y-2 p-2.5">
        <input
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          onBlur={() => caption !== item.caption && onChange({ caption })}
          placeholder="Add a caption…"
          aria-label="Caption"
          className="w-full border-b border-transparent bg-transparent text-sm italic outline-none focus:border-rule"
        />
        <div className="flex items-center justify-between gap-2">
          <select
            value={item.category ?? ""}
            onChange={(e) => onChange({ category: e.target.value || null })}
            aria-label="Photography type"
            className="bg-transparent text-xs uppercase tracking-[0.12em] text-muted outline-none"
          >
            <option value="">No type</option>
            {specialties.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => confirm("Remove this photograph?") && onDelete()}
            className="text-xs uppercase tracking-[0.12em] text-muted hover:text-rust"
          >
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}
