"use client";

import { useState } from "react";
import { X } from "lucide-react";

interface GalleryItem {
  id: string;
  imageUrl: string;
  caption: string | null;
}

export function PublicGalleryGrid({ items }: { items: GalleryItem[] }) {
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  if (items.length === 0) return null;

  return (
    <section className="px-5 pb-8" data-component="PublicBioGallery">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
        Hình ảnh hoạt động CLB
      </h2>
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((item) => (
          <figure
            key={item.id}
            onClick={() => setSelected(item)}
            className="group relative rounded-xl overflow-hidden bg-slate-100 border border-slate-200 aspect-[4/3] cursor-pointer"
          >
            <img
              src={item.imageUrl}
              alt={item.caption || "Hình ảnh CLB"}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
            />
            {item.caption && (
              <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-2.5 py-2 text-[11px] font-medium text-white truncate">
                {item.caption}
              </figcaption>
            )}
          </figure>
        ))}
      </div>

      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700"
          >
            <button
              onClick={() => setSelected(null)}
              aria-label="Đóng ảnh"
              className="absolute top-3 right-3 p-2 rounded-full bg-black/60 text-white hover:bg-black cursor-pointer z-10"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={selected.imageUrl}
              alt={selected.caption || "Hình ảnh CLB"}
              className="w-full max-h-[75vh] object-contain bg-black"
            />
            {selected.caption && (
              <p className="px-4 py-3 text-xs text-slate-200 text-center">
                {selected.caption}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
