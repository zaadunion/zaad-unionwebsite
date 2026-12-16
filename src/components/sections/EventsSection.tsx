import { motion } from 'motion/react';
import { Calendar, MapPin } from 'lucide-react';
import { UnionEvent } from '@/src/types/union';
import { sanitizeUrl } from '@/src/lib/validation';

export function EventsSection({ events }: { events: UnionEvent[] }) {

  return (
    <section id="events" className="w-full px-4 py-16 sm:px-6 lg:px-8 xl:px-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="beam-divider beam-delay-2 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/10 pb-6"
      >
        <div>
          <p className="font-mono-tabular text-xs sm:text-sm font-medium tracking-wide text-[#51C4E5]">
            03 · Events &amp; Activities
          </p>
          <h2 className="mt-2 text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Programs &amp; <span className="text-saath-gradient">Milestones</span>
          </h2>
        </div>

      </motion.div>

      {events.length === 0 ? (
        <div className="glass-panel rounded-3xl p-10 text-center text-sm text-[#A9B1BC]">
          No events published yet. Publish events from the Admin Dashboard.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {events.map((ev, idx) => {
            const poster = sanitizeUrl(ev.posterUrl);
            return (
              <motion.article
                key={ev.id}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.04, 0.2),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{ '--beam-delay': `${(idx % 3) * 1.9}s` } as React.CSSProperties}
                  className="beam-card glass-panel group flex flex-col overflow-hidden rounded-2xl hover:border-white/20 hover:-translate-y-0.5 transition-all duration-200"
                >
                  <div className="relative h-52 w-full bg-[#112445] overflow-hidden">
                    {poster ? (
                      <img
                        src={poster}
                        alt={`${ev.title} (${ev.eventDate}) — ZAAD Students Union Event`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#327DBB]/15 to-[#071124] text-xs font-medium text-[#A9B1BC]">
                        Event Poster
                      </div>
                    )}
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0C1B36] via-transparent to-transparent" />
                  </div>

                  <div className="flex-1 p-6 space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#51C4E5]">
                      <span className="font-semibold capitalize">{ev.status}</span>
                      <span aria-hidden="true" className="text-white/25">·</span>
                      <span className="inline-flex items-center gap-1 font-mono-tabular text-[#A9B1BC]">
                        <Calendar className="h-3.5 w-3.5 text-[#51C4E5]" /> {ev.eventDate}
                      </span>
                      {ev.location && (
                        <>
                          <span aria-hidden="true" className="text-white/25">·</span>
                          <span className="inline-flex items-center gap-1 text-[#A9B1BC]">
                            <MapPin className="h-3.5 w-3.5 text-[#51C4E5]" /> {ev.location}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white leading-snug">
                      {ev.title}
                    </h3>
                  <p className="text-sm sm:text-base leading-relaxed text-[#A9B1BC]">{ev.description}</p>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
