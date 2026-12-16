import { useState } from 'react';
import { motion } from 'motion/react';
import { Compass, Target, HeartHandshake, History } from 'lucide-react';
import { SiteSettings } from '@/src/types/union';
import { sanitizeUrl } from '@/src/lib/validation';

export function AboutSection({ settings }: { settings: SiteSettings }) {
  const [imgFailed, setImgFailed] = useState(false);
  const aboutImg = sanitizeUrl(settings.aboutImage);

  const pillars = [
    { icon: History, title: 'Union History', text: settings.aboutHistory },
    { icon: Compass, title: 'Our Vision', text: settings.aboutVision },
    { icon: Target, title: 'Our Mission', text: settings.aboutMission },
    { icon: HeartHandshake, title: 'Our Values', text: settings.aboutValues },
  ];

  return (
    <section id="about" className="w-full px-4 py-20 sm:px-6 lg:px-8 xl:px-10">
      <div className="mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono-tabular text-xs sm:text-sm font-medium tracking-wide text-[#51C4E5]">
            01 · About ZAAD · SA&apos;ADA
          </p>
          <h2 className="mt-2 text-balance text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white leading-tight">
            Advancing Academic &amp;{' '}
            <span className="text-saath-gradient">Da&apos;wa Excellence</span>
          </h2>
        </div>
        <p className="max-w-xl text-sm sm:text-base lg:text-lg leading-relaxed text-[#A9B1BC]">
          Our institutional foundation, scholarly purpose, and guiding commitments at Islamic Da&apos;wa Academy.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
        {/* Left Column: Feature Photograph with Measured Contrast Scrim */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="lg:col-span-5 flex"
        >
          <div className="beam-card beam-delay-2 group relative w-full min-h-[340px] overflow-hidden rounded-3xl border border-white/10 bg-[#0C1B36]">
            {aboutImg && !imgFailed ? (
              <>
                <img
                  src={aboutImg}
                  alt={`About ${settings.unionName} at ${settings.institutionInfo || "Islamic Da'wa Academy"}`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#071124]/90 via-[#071124]/30 to-transparent" />
              </>
            ) : (
              <div className="flex h-full min-h-[340px] w-full flex-col items-center justify-center p-8 text-center">
                <p className="text-sm font-semibold text-white">Union Feature Photograph</p>
                <p className="mt-1 text-xs text-[#A9B1BC]">
                  Upload or replace this image in the Admin Dashboard.
                </p>
              </div>
            )}

            <div className="absolute inset-x-0 bottom-0 p-6">
              <p className="text-sm font-semibold text-[#51C4E5]">{settings.unionName}</p>
              <p className="mt-1 text-base sm:text-lg font-medium text-white/95 leading-snug">
                {settings.tagline}
              </p>
            </div>
          </div>
        </motion.div>

        {/* Right Column: Hairline-Divided 2x2 Editorial Pillar Grid */}
        <div className="beam-card beam-delay-4 lg:col-span-7 overflow-hidden rounded-3xl border border-white/10 bg-[#0C1B36] grid grid-cols-1 sm:grid-cols-2">
          {pillars.map((pillar, idx) => (
            <motion.div
              key={pillar.title}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className={`group p-6 sm:p-8 flex flex-col justify-between transition-colors duration-200 hover:bg-white/[0.025] border-white/10 ${
                idx > 0 ? 'border-t' : ''
              } ${idx < 2 ? 'sm:border-t-0' : 'sm:border-t'} ${
                idx % 2 === 1 ? 'sm:border-l' : ''
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono-tabular text-sm font-semibold text-[#51C4E5]">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <pillar.icon className="h-5 w-5 text-[#A9B1BC] group-hover:text-[#51C4E5] transition-colors" />
                </div>
                <h3 className="mt-4 text-xl lg:text-2xl font-bold tracking-tight text-white">
                  {pillar.title}
                </h3>
                <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#A9B1BC]">{pillar.text}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
