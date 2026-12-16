import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Crown, User } from 'lucide-react';
import { CommitteeMember } from '@/src/types/union';
import { sanitizeUrl } from '@/src/lib/validation';

export function CommitteeSection({ members }: { members: CommitteeMember[] }) {
  const president = members.find((m) => m.isPresident) || members[0];
  const coreCommittee = members.filter((m) => m.id !== president?.id);
  const [activeMember, setActiveMember] = useState<CommitteeMember | undefined>(
    coreCommittee[0] || president
  );

  useEffect(() => {
    if (!activeMember || !members.some((m) => m.id === activeMember.id)) {
      setActiveMember(coreCommittee[0] || president);
    }
  }, [members, activeMember, coreCommittee, president]);

  if (!members.length) return null;

  const presidentPhoto =
    sanitizeUrl(president?.photoUrl) ||
    '/assets/aistudio/WhatsApp_Image_2026-11-24_at_11.03.51_AM__1__55dc6938.jpeg';
  const activePhoto = sanitizeUrl(activeMember?.photoUrl);

  return (
    <section id="committee" className="w-full px-4 py-12 sm:px-6 lg:px-8 xl:px-10">
      <div className="relative overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-white/10 bg-[#0C1B36] p-6 sm:p-10 md:p-12 shadow-2xl">
        {/* Section Header */}
        <div className="beam-divider beam-delay-1 mb-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-white/10 pb-6">
          <div>
            <p className="font-mono-tabular text-xs sm:text-sm font-medium tracking-wide text-[#51C4E5]">
              02 · Executive Wing
            </p>
            <h2 className="mt-2 text-balance text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
              President &amp; <span className="text-saath-gradient">Core Committee</span>
            </h2>
          </div>
          <p className="max-w-xl text-sm sm:text-base lg:text-lg text-[#A9B1BC]">
            Elected officeholders steering student welfare, academic programs, and representation under SA&apos;ADA.
          </p>
        </div>

        {/* President Spotlight */}
        {president && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            whileHover={{ y: -4, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="beam-card beam-delay-1 group mb-12 grid grid-cols-1 gap-8 rounded-3xl border border-white/10 bg-[#112445] p-6 sm:p-8 lg:grid-cols-12 items-center transition-[border-color,box-shadow] duration-200 ease-out hover:border-white/30 hover:shadow-[0_20px_44px_-22px_rgba(81,196,229,0.28)]"
          >
            <div className="lg:col-span-4">
              <div className="relative mx-auto aspect-square max-w-[260px] overflow-hidden rounded-2xl border border-white/15 bg-[#152A4F] flex items-center justify-center transition-colors duration-200 group-hover:border-[#51C4E5]/40">
                {presidentPhoto ? (
                  <img
                    src={presidentPhoto}
                    alt={`${president.fullName} — ${president.position}, ZAAD Students Union`}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex flex-col items-center justify-center p-6 text-center">
                    <User className="h-16 w-16 text-[#51C4E5]/60" />
                    <span className="mt-2 text-xs text-[#A9B1BC]">President Portrait</span>
                  </div>
                )}
              </div>
            </div>

            <div className="lg:col-span-8 space-y-4 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#51C4E5]">
                <Crown className="h-4 w-4" />
                <span>{president.position}</span>
                <span aria-hidden="true" className="text-white/30">·</span>
                <span className="text-[#A9B1BC]">Executive Lead</span>
              </div>
              <h3 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
                {president.fullName}
              </h3>
              <p className="text-base sm:text-lg leading-relaxed text-[#C7CED8] max-w-3xl mx-auto lg:mx-0">
                {president.biography}
              </p>

              <div className="flex flex-wrap justify-center lg:justify-start gap-4 pt-1">
                {Object.entries(president.socialLinks || {}).map(([platform, url]) => {
                  const safe = sanitizeUrl(url);
                  return safe ? (
                    <a
                      key={platform}
                      href={safe}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-semibold capitalize text-[#51C4E5] hover:text-white hover:underline underline-offset-4 transition"
                    >
                      {platform}
                    </a>
                  ) : null;
                })}
              </div>
            </div>
          </motion.div>
        )}

        {/* Core Committee Interactive Roster + Spotlight Card */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 space-y-5">
            <div>
              <h3 className="text-2xl lg:text-3xl font-bold tracking-tight text-white">
                Executive Roster
              </h3>
              <p className="mt-1.5 text-sm sm:text-base text-[#A9B1BC]">
                Select any officeholder to view their role and biography.
              </p>
            </div>

            <div className="space-y-2.5">
              {coreCommittee.map((member, index) => {
                const isSelected = activeMember?.id === member.id;
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => setActiveMember(member)}
                    className={`group w-full flex items-center justify-between rounded-2xl border px-5 py-4 text-left transition-[transform,border-color,background-color,box-shadow] duration-200 ease-out hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] ${
                      isSelected
                        ? 'border-[#51C4E5]/45 bg-[#327DBB]/18 text-white shadow-[0_12px_28px_-18px_rgba(81,196,229,0.35)] hover:border-[#51C4E5]/70'
                        : 'border-white/10 bg-[#112445] text-[#D4D8DD] hover:border-white/30 hover:bg-[#152A4F] hover:shadow-[0_12px_28px_-18px_rgba(81,196,229,0.22)]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className="font-mono-tabular text-sm font-semibold text-[#51C4E5] shrink-0">
                        {String(index + 1).padStart(2, '0')}.
                      </span>
                      <div className="min-w-0">
                        <div className="text-base sm:text-lg font-semibold text-white truncate">{member.fullName}</div>
                        <div className="text-xs sm:text-sm text-[#A9B1BC] truncate">{member.position}</div>
                      </div>
                    </div>
                    <ArrowRight
                      className={`h-4 w-4 shrink-0 transition-transform duration-200 ease-out ${
                        isSelected
                          ? 'text-[#51C4E5] translate-x-1'
                          : 'text-[#A9B1BC] group-hover:translate-x-1 group-hover:text-[#51C4E5]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Spotlight Preview Card */}
          <div className="lg:col-span-6 flex">
            <AnimatePresence mode="wait">
              {activeMember && (
                <motion.div
                  key={activeMember.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  whileHover={{ y: -4, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="beam-card beam-delay-3 group grid w-full grid-cols-1 sm:grid-cols-2 gap-6 rounded-3xl border border-white/10 bg-[#112445] p-5 items-stretch transition-[border-color,box-shadow] duration-200 ease-out hover:border-white/30 hover:shadow-[0_20px_44px_-22px_rgba(81,196,229,0.28)]"
                >
                  <div className="aspect-[4/5] sm:aspect-auto overflow-hidden rounded-2xl border border-white/10 bg-[#152A4F] flex items-center justify-center transition-colors duration-200 group-hover:border-[#51C4E5]/35">
                    {activePhoto ? (
                      <img
                        src={activePhoto}
                        alt={`${activeMember.fullName} — ${activeMember.position}, ZAAD Students Union`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center p-6 text-center">
                        <User className="h-14 w-14 text-[#A9B1BC]/40" />
                        <span className="mt-2 text-xs text-[#A9B1BC]/70">Profile Photo</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col justify-between space-y-4 py-1">
                    <div>
                      <p className="text-xs sm:text-sm font-semibold text-[#51C4E5]">
                        {activeMember.position}
                      </p>
                      <h4 className="mt-2 text-xl sm:text-2xl lg:text-3xl font-bold tracking-tight text-white">
                        {activeMember.fullName}
                      </h4>
                      <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#A9B1BC]">
                        {activeMember.biography ||
                          "Executive committee member of ZAAD Students Union under SA'ADA."}
                      </p>
                      <div className="mt-4 flex flex-wrap gap-3">
                        {Object.entries(activeMember.socialLinks || {}).map(([platform, url]) => {
                          const safe = sanitizeUrl(url);
                          return safe ? (
                            <a
                              key={platform}
                              href={safe}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs font-semibold capitalize text-[#51C4E5] hover:text-white transition"
                            >
                              {platform}
                            </a>
                          ) : null;
                        })}
                      </div>
                    </div>
                    <div className="border-t border-white/10 pt-4">
                      <p className="text-xs font-semibold text-white">ZAAD Executive Council</p>
                      <p className="mt-1 text-xs text-[#A9B1BC]">
                        Serving academic advancement of da&apos;wa under SA&apos;ADA at Islamic Da&apos;wa Academy.
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </section>
  );
}
