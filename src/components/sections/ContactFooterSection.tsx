import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, MapPin, Send, CheckCircle2, AlertCircle, Instagram } from 'lucide-react';
import { SiteSettings } from '@/src/types/union';
import { UnionLogo } from '@/src/components/UnionLogo';
import { submitContactMessage } from '@/src/lib/unionStore';
import { isValidEmail, sanitizeUrl } from '@/src/lib/validation';

interface ContactFooterSectionProps {
  settings: SiteSettings;
  onNavigate?: (path: string) => void;
}

export function ContactFooterSection({
  settings,
  onNavigate,
}: ContactFooterSectionProps) {
  const [form, setForm] = useState({
    senderName: '',
    senderEmail: '',
    subject: '',
    message: '',
  });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSent(false);

    if (!form.senderName.trim() || !form.subject.trim() || !form.message.trim()) {
      setError('Please fill in your name, subject, and message.');
      return;
    }
    if (!isValidEmail(form.senderEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setSending(true);
    try {
      await submitContactMessage(form);
      setSent(true);
      setForm({ senderName: '', senderEmail: '', subject: '', message: '' });
    } catch {
      setError('Unable to send message right now. Please try again shortly.');
    } finally {
      setSending(false);
    }
  };

  return (
    <footer id="contact" className="w-full px-4 pb-8 pt-16 sm:px-6 lg:px-8 xl:px-10">
      {/* Architectural Contact Block */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className="beam-card beam-delay-2 mb-8 grid grid-cols-1 gap-8 rounded-[2rem] border border-white/10 bg-[#0C1B36] p-6 sm:p-10 lg:grid-cols-12"
      >
        <div className="lg:col-span-5 space-y-5">
          <p className="font-mono-tabular text-xs sm:text-sm font-medium tracking-wide text-[#51C4E5]">
            05 · Connect With Us
          </p>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white">
            Get in Touch Today
          </h2>
          <p className="text-sm sm:text-base leading-relaxed text-[#A9B1BC]">
            Have student proposals, event collaborations, or questions? Send a direct message to the executive committee.
          </p>

          <div className="space-y-3 border-t border-white/10 pt-5 text-sm sm:text-base text-[#C7CED8]">
            <div className="flex items-center gap-3">
              <Mail className="h-4 w-4 text-[#51C4E5] shrink-0" />
              <span>{settings.contactEmail}</span>
            </div>
            <div className="flex items-center gap-3">
              <MapPin className="h-4 w-4 text-[#51C4E5] shrink-0" />
              <span>{settings.institutionInfo}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              maxLength={120}
              placeholder="Your Full Name"
              value={form.senderName}
              onChange={(e) => setForm({ ...form, senderName: e.target.value })}
              className="rounded-xl border border-white/10 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#A9B1BC]/60 focus:border-[#51C4E5] focus:outline-none"
            />
            <input
              required
              type="email"
              maxLength={160}
              placeholder="Your Email Address"
              value={form.senderEmail}
              onChange={(e) => setForm({ ...form, senderEmail: e.target.value })}
              className="rounded-xl border border-white/10 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#A9B1BC]/60 focus:border-[#51C4E5] focus:outline-none"
            />
          </div>
          <input
            required
            maxLength={180}
            placeholder="Subject"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#A9B1BC]/60 focus:border-[#51C4E5] focus:outline-none"
          />
          <textarea
            required
            rows={4}
            maxLength={2500}
            placeholder="Write your message..."
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            className="w-full rounded-xl border border-white/10 bg-[#071124] px-4 py-3 text-sm text-white placeholder:text-[#A9B1BC]/60 focus:border-[#51C4E5] focus:outline-none"
          />
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 rounded-xl bg-saath-gradient px-6 py-3 text-sm font-semibold text-white hover:opacity-95 hover:-translate-y-0.5 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] transition-all duration-150 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              {sending ? 'Sending...' : 'Send Message'}
            </button>
            <AnimatePresence mode="wait">
              {sent && (
                <motion.span
                  key="sent"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-1.5 text-xs font-medium text-[#51C4E5]"
                >
                  <CheckCircle2 className="h-4 w-4" /> Message received by the union team.
                </motion.span>
              )}
              {error && (
                <motion.span
                  key="err"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex items-center gap-1.5 text-xs font-medium text-red-400"
                >
                  <AlertCircle className="h-4 w-4" /> {error}
                </motion.span>
              )}
            </AnimatePresence>
          </div>
        </form>
      </motion.div>

      {/* Institutional Deep-Royal Footer Card */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.4, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
        className="beam-card beam-delay-4 rounded-[2rem] border border-white/15 bg-gradient-to-br from-[#123556] via-[#1B5282] to-[#2673A8] p-8 sm:p-10 text-white shadow-2xl"
      >
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5 space-y-3">
            <UnionLogo logoUrl={settings.logoUrl} name={settings.unionName} size="md" />
            <p className="text-sm sm:text-base text-white/90 max-w-md leading-relaxed">
              {settings.tagline} — {settings.heroDescription}
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5 text-sm sm:text-base">
            <h3 className="font-bold text-white">Navigation</h3>
            <div className="flex flex-col gap-1.5 text-white/90">
              <a href="#hero" className="hover:text-white hover:underline underline-offset-4">Home</a>
              <a href="#about" className="hover:text-white hover:underline underline-offset-4">About Us</a>
              <a href="#committee" className="hover:text-white hover:underline underline-offset-4">Core Committee</a>
              <a href="#gallery" className="hover:text-white hover:underline underline-offset-4">Gallery</a>
              <a href="#events" className="hover:text-white hover:underline underline-offset-4">Events</a>
            </div>
          </div>

          <div className="md:col-span-4 space-y-3 text-sm sm:text-base">
            <h3 className="font-bold text-white">Office &amp; Social</h3>
            <p className="text-white/90">
              <a
                href="https://dawaacademy.in"
                target="_blank"
                rel="noreferrer"
                className="no-underline hover:text-white transition"
              >
                {settings.institutionInfo}
              </a>
            </p>
            <p className="text-white/90">
              {isValidEmail(settings.contactEmail) ? (
                <a
                  href={`https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
                    settings.contactEmail.trim()
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Compose email to ${settings.contactEmail.trim()} in Gmail`}
                  className="no-underline hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] rounded"
                >
                  {settings.contactEmail}
                </a>
              ) : (
                settings.contactEmail
              )}
            </p>
            <p>
              <a
                href="/admin"
                onClick={(e) => {
                  if (
                    onNavigate &&
                    !e.metaKey &&
                    !e.ctrlKey &&
                    !e.shiftKey &&
                    !e.altKey
                  ) {
                    e.preventDefault();
                    onNavigate('/admin');
                  }
                }}
                className="text-white/90 no-underline hover:text-white transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] rounded"
              >
                Admin Panel
              </a>
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-1">
              {Object.entries(settings.socialLinks || {}).map(([name, url]) => {
                const safe = sanitizeUrl(url);
                if (!safe) return null;
                const isInstagram = name.toLowerCase() === 'instagram';
                return (
                  <a
                    key={name}
                    href={safe}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={isInstagram ? 'Instagram · zaad_union' : name}
                    className="inline-flex items-center gap-1.5 text-white/90 no-underline hover:text-white transition"
                  >
                    {isInstagram ? (
                      <>
                        <Instagram className="h-4 w-4 text-white shrink-0" aria-hidden="true" />
                        <span>zaad_union</span>
                      </>
                    ) : (
                      <span className="capitalize">{name}</span>
                    )}
                  </a>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-white/20 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs sm:text-sm text-white/85">
          <span>
            &copy; {new Date().getFullYear()} {settings.unionName}. All rights reserved.
          </span>
        </div>
      </motion.div>
    </footer>
  );
}
