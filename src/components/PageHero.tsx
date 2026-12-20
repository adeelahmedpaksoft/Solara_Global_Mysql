/** Page header. With `image`, the picture sits on the right on large screens (under the text on small ones). */
export function PageHero({ eyebrow, title, lead, image, imageAlt = '' }: { eyebrow: string; title: string; lead?: string; image?: string; imageAlt?: string }) {
  return (
    <section className="relative overflow-hidden bg-hero py-16 text-white sm:py-20">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(50%_80%_at_85%_30%,rgba(217,180,91,0.16),transparent_70%)]" />
      <div className={`container-x relative ${image ? 'grid items-center gap-12 lg:grid-cols-[0.8fr_1.2fr]' : ''}`}>
        <div>
          <span className="eyebrow !text-gold-400">{eyebrow}</span>
          <h1 className="max-w-3xl font-serif text-5xl font-medium leading-tight sm:text-6xl">{title}</h1>
          {lead && <p className="mt-6 max-w-2xl text-lg font-light leading-relaxed text-white/80">{lead}</p>}
        </div>
        {image && (
          <div className="overflow-hidden rounded-3xl border border-gold-400/30 shadow-2xl shadow-black/40">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt={imageAlt} width={1280} height={720} className="h-auto w-full" />
          </div>
        )}
      </div>
    </section>
  );
}
