export function PageHeader({ eyebrow, title, subtitle, actions }) {
  return (
    <section className="bg-gradient-to-br from-[#0f2544] via-[#132f55] to-[#09172b] text-[#faf8f4] border-b border-[#c89b3c]/30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            {eyebrow && (
              <div className="inline-flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-[#e0b85a] font-semibold mb-3">
                <span className="w-6 h-[1px] bg-[#e0b85a]" />
                {eyebrow}
              </div>
            )}
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white">
              {title}
            </h1>
            {subtitle && (
              <p className="mt-3 text-base text-[#faf8f4]/80 leading-relaxed">
                {subtitle}
              </p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
        </div>
      </div>
    </section>
  );
}
