'use client';
import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export interface GalleryPhoto { id: string; alt: string }

/** Photo grid with a click-to-enlarge viewer (arrow keys and Esc work). Thumbnails: /projects/<id>-t.jpg, large: /projects/<id>.jpg */
export function ProjectGallery({ photos }: { photos: GalleryPhoto[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + photos.length) % photos.length)), [photos.length]);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [open, close, step]);

  return (
    <>
      <div className={`grid grid-cols-2 gap-3 sm:gap-4 ${photos.length <= 2 ? "lg:grid-cols-2" : "lg:grid-cols-3"}`}>
        {photos.map((p, i) => (
          <button key={p.id} type="button" onClick={() => setOpen(i)} aria-label={`Enlarge photo: ${p.alt}`}
            className={`group relative overflow-hidden rounded-2xl border border-navy-100/70 bg-navy-50 shadow-card ${i === 0 && photos.length > 2 ? 'col-span-2 lg:col-span-2 lg:row-span-2' : ''}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/projects/${p.id}-t.jpg`} alt={p.alt} loading="lazy" className="aspect-[4/3] h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-navy-950/40 to-transparent opacity-0 transition group-hover:opacity-100" />
          </button>
        ))}
      </div>

      {open !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/95 p-4" role="dialog" aria-modal="true" aria-label="Project photo" onClick={close}>
          <button type="button" onClick={close} aria-label="Close" className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><X size={22} /></button>
          {photos.length > 1 && (
            <>
              <button type="button" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous photo" className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronLeft size={24} /></button>
              <button type="button" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next photo" className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"><ChevronRight size={24} /></button>
            </>
          )}
          <figure className="max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/projects/${photos[open].id}.jpg`} alt={photos[open].alt} className="max-h-[82vh] w-auto rounded-xl object-contain" />
            <figcaption className="mt-3 text-center text-sm text-white/70">{photos[open].alt} · {open + 1} / {photos.length}</figcaption>
          </figure>
        </div>
      )}
    </>
  );
}
