import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'motion/react';
import { Menu, X } from 'lucide-react';
import { SiteSettings } from '@/src/types/union';
import { UnionLogo } from '@/src/components/UnionLogo';
import zaadLogoBg from '@/src/assets/images/Zaad-removebg-preview (1).png';

interface HeroSectionProps {
  settings: SiteSettings;
}

interface StickyState {
  pinned: boolean;
  top: number;
  left: number;
  width: number;
  navHeight: number;
  headerMinHeight: number;
}

const STICKY_TOP_PX = 16;

const NAV_LINKS = [
  { label: 'Home', href: '#hero' },
  { label: 'About Us', href: '#about' },
  { label: 'Core Committee', href: '#committee' },
  { label: 'Events', href: '#events' },
  { label: 'Gallery', href: '#gallery' },
  { label: 'Contact', href: '#contact' },
];

export function HeroSection({ settings }: HeroSectionProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>('#hero');
  const headerRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLDivElement | null>(null);
  const [sticky, setSticky] = useState<StickyState>({
    pinned: false,
    top: STICKY_TOP_PX,
    left: 0,
    width: 0,
    navHeight: 0,
    headerMinHeight: 0,
  });

  const updateScrollState = useCallback(() => {
    const headerEl = headerRef.current;
    const navEl = navRef.current;
    if (!headerEl || !navEl) return;

    const headerStyle = window.getComputedStyle(headerEl);
    const padTop = parseFloat(headerStyle.paddingTop) || 0;
    const padLeft = parseFloat(headerStyle.paddingLeft) || 0;
    const padRight = parseFloat(headerStyle.paddingRight) || 0;
    const headerRect = headerEl.getBoundingClientRect();
    const navHeight = navEl.offsetHeight;
    const naturalTop = headerRect.top + padTop;

    // Determine active section for nav scroll-spy
    const focusLine = Math.max(130, STICKY_TOP_PX + navHeight + 56);
    const atBottom =
      window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
    let currentSection = NAV_LINKS[0].href;

    if (atBottom && document.getElementById('contact')) {
      currentSection = '#contact';
    } else {
      let bestTop = -Infinity;
      for (const link of NAV_LINKS) {
        const el = document.getElementById(link.href.slice(1));
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= focusLine && rect.top > bestTop) {
          bestTop = rect.top;
          currentSection = link.href;
        }
      }
    }
    setActiveHref((prev) => (prev === currentSection ? prev : currentSection));

    if (naturalTop > STICKY_TOP_PX) {
      setSticky((prev) =>
        !prev.pinned
          ? prev
          : {
              pinned: false,
              top: STICKY_TOP_PX,
              left: 0,
              width: 0,
              navHeight: 0,
              headerMinHeight: 0,
            }
      );
      return;
    }

    const availableWidth = headerRect.width - padLeft - padRight;
    const width = Math.round(availableWidth);
    const left = Math.round(headerRect.left + padLeft);
    const headerMinHeight = Math.ceil(navHeight + padTop);

    let nextTop = STICKY_TOP_PX;
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      const contactTop = contactEl.getBoundingClientRect().top;
      const pushThreshold = STICKY_TOP_PX + navHeight + 12;
      if (contactTop <= pushThreshold) {
        nextTop = contactTop - navHeight - 12;
      }
    }

    setSticky((prev) => {
      if (
        prev.pinned &&
        Math.abs(prev.top - nextTop) < 0.5 &&
        prev.left === left &&
        prev.width === width &&
        prev.navHeight === navHeight &&
        prev.headerMinHeight === headerMinHeight
      ) {
        return prev;
      }
      return {
        pinned: true,
        top: nextTop,
        left,
        width,
        navHeight,
        headerMinHeight,
      };
    });
  }, []);

  useEffect(() => {
    let rafId = 0;
    const schedule = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateScrollState();
      });
    };

    updateScrollState();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, [updateScrollState]);

  return (
    <section id="hero" className="relative px-3 pt-3 sm:px-6 sm:pt-5 lg:px-8 lg:pt-6 xl:px-10">
      {/* Main Architectural Showcase Container */}
      <div className="beam-card relative w-full min-h-[680px] sm:min-h-[760px] lg:min-h-[calc(100vh-3rem)] flex flex-col justify-between overflow-hidden rounded-[2rem] md:rounded-[2.5rem] border border-white/10 bg-[#0C1B36] text-white shadow-2xl">
        {/* Subtle Architectural Grid & Soft Top Radial Vignette */}
        <div className="pointer-events-none absolute inset-0 bg-architectural-grid opacity-80" />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 75% 55% at 50% 0%, rgba(50, 125, 187, 0.16) 0%, rgba(81, 196, 229, 0.05) 42%, transparent 78%)',
          }}
        />
        {/* Delicate Architectural Hairline Seal Geometry */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center overflow-hidden"
        >
          <motion.svg
            className="h-[440px] w-[440px] sm:h-[540px] sm:w-[540px] shrink-0 opacity-[0.14]"
            viewBox="0 0 400 400"
            fill="none"
            animate={{ rotate: 360 }}
            transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
          >
            <circle cx="200" cy="200" r="190" stroke="#51C4E5" strokeWidth="1.15" strokeDasharray="4 6" />
            <motion.circle
              cx="200"
              cy="200"
              r="138"
              stroke="#FFFFFF"
              strokeWidth="0.85"
              animate={{ scale: [0.97, 1.03, 0.97], opacity: [0.65, 1, 0.65] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformOrigin: '200px 200px' }}
            />
            <line x1="200" y1="0" x2="200" y2="400" stroke="#FFFFFF" strokeWidth="0.6" />
            <line x1="0" y1="200" x2="400" y2="200" stroke="#FFFFFF" strokeWidth="0.6" />
          </motion.svg>
        </div>
        {/* Low-Opacity ZAAD Emblem Backdrop (in front of rotating shape, just below z-10 text) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[4]"
          style={{
            background:
              'radial-gradient(circle at 50% 50%, rgba(12, 27, 54, 0.72) 0%, rgba(12, 27, 54, 0.32) 34%, transparent 60%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[5] flex items-center justify-center overflow-hidden"
        >
          <img
            src={zaadLogoBg}
            alt=""
            className="w-[380px] sm:w-[540px] lg:w-[660px] max-w-[92%] object-contain opacity-[0.26] drop-shadow-[0_0_28px_rgba(7,17,36,0.98)] select-none"
          />
        </div>

        {/* Sticky / Floating Architectural Top Bar (3-Zone Contract) */}
        <header
          ref={headerRef}
          style={sticky.pinned ? { minHeight: `${sticky.headerMinHeight}px` } : undefined}
          className="relative z-30 px-3 pt-3 sm:px-8 sm:pt-6"
        >
          <div
            ref={navRef}
            style={
              sticky.pinned
                ? {
                    position: 'fixed',
                    top: `${sticky.top}px`,
                    left: `${sticky.left}px`,
                    width: `${sticky.width}px`,
                    zIndex: 40,
                    pointerEvents: sticky.top <= -sticky.navHeight ? 'none' : undefined,
                  }
                : undefined
            }
            className={`mx-auto w-full flex items-center justify-between gap-4 sm:gap-6 rounded-xl sm:rounded-2xl border bg-[#09152B]/92 px-3 py-1.5 sm:px-6 sm:py-2 backdrop-blur-md transition-shadow duration-200 ${
              sticky.pinned
                ? 'border-white/15 shadow-[0_16px_40px_rgba(0,0,0,0.65)]'
                : 'border-white/10'
            }`}
          >
            {/* Zone 1: Brand Title */}
            <a
              href="#hero"
              className="group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] rounded-xl transition-opacity hover:opacity-95"
            >
              <UnionLogo
                logoUrl={settings.logoUrl}
                name="ZAAD"
                size="md"
                logoClassName="h-9 w-9 sm:h-12 sm:w-12"
                imgClassName="h-full w-auto max-w-full object-contain transition-transform duration-300 ease-out group-hover:scale-110"
                textClassName="text-lg sm:text-[22px]"
              />
            </a>

            {/* Zone 2: Clean Single-Line Typographic Navigation Links */}
            <nav className="hidden lg:flex items-center gap-7 text-sm lg:text-[15px] font-medium">
              {NAV_LINKS.map((item) => {
                const isActive = activeHref === item.href;
                return (
                  <a
                    key={item.href}
                    href={item.href}
                    onClick={() => setActiveHref(item.href)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] rounded ${
                      isActive ? 'text-white' : 'text-[#A9B1BC] hover:text-white'
                    }`}
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#51C4E5] transition-transform duration-200 origin-left ${
                        isActive ? 'scale-x-100' : 'scale-x-0'
                      }`}
                    />
                  </a>
                );
              })}
            </nav>

            {/* Zone 3: Mobile Menu Trigger */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden rounded-lg sm:rounded-xl p-1.5 sm:p-2 text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#51C4E5] transition shrink-0"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {/* Mobile Drawer */}
          {mobileOpen && (!sticky.pinned || sticky.top > -sticky.navHeight) && (
            <div
              style={
                sticky.pinned
                  ? {
                      position: 'fixed',
                      top: `${sticky.top + sticky.navHeight + 8}px`,
                      left: `${sticky.left}px`,
                      width: `${sticky.width}px`,
                      zIndex: 40,
                    }
                  : undefined
              }
              className="mt-2 rounded-2xl border border-white/10 bg-[#09152B]/98 p-4 shadow-2xl backdrop-blur-md lg:hidden"
            >
              <div className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const isActive = activeHref === item.href;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => {
                        setActiveHref(item.href);
                        setMobileOpen(false);
                      }}
                      className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors duration-150 ${
                        isActive
                          ? 'bg-[#327DBB]/20 text-[#51C4E5]'
                          : 'text-[#A9B1BC] hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {item.label}
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {/* Hero Composition */}
        <div className="relative z-10 flex flex-1 flex-col justify-between px-6 pt-10 pb-10 sm:px-10 lg:px-12 sm:pt-14 sm:pb-14">
          <div className="mx-auto my-auto max-w-6xl py-8 sm:py-12 text-center">
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.45, delay: 0.62, ease: [0.16, 1, 0.3, 1] }}
              className="inline-flex flex-wrap items-center justify-center gap-2.5 text-sm sm:text-base lg:text-lg font-medium text-[#51C4E5]"
            >
              <span>{settings.heroBadgeSubtitle || "Union under SA'ADA"}</span>
              <span aria-hidden="true" className="text-white/30">·</span>
              <span className="text-[#D4D8DD]">
                {settings.heroBadgeTitle || "Islamic Da'wa Academy"}
              </span>
            </motion.div>

            {(() => {
              const words = settings.unionName.trim().split(/\s+/).filter(Boolean);
              const leadWord = words[0] || 'ZAAD';
              const restWords = words.slice(1);
              return (
                <h1 className="mt-4 text-balance text-center">
                  <motion.span
                    initial={{ opacity: 0, y: 24, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{
                      duration: 0.58,
                      delay: 0.05,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="zaad-shimmer-text block text-[44px] leading-[1.02] font-extrabold tracking-[-0.035em] sm:text-[72px] lg:text-[96px] xl:text-[116px]"
                  >
                    {leadWord}
                  </motion.span>
                  {restWords.length > 0 && (
                    <span className="mt-1.5 sm:mt-2 block text-[38px] leading-[1.06] font-semibold tracking-[-0.025em] text-white/75 sm:text-[66px] lg:text-[88px] xl:text-[104px]">
                      {restWords.map((word, idx) => (
                        <span key={`${word}-${idx}`}>
                          <motion.span
                            initial={{ opacity: 0, y: 20, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            transition={{
                              duration: 0.54,
                              delay: 0.16 + idx * 0.09,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="inline-block"
                          >
                            {word}
                          </motion.span>
                          {idx < restWords.length - 1 ? ' ' : ''}
                        </span>
                      ))}
                    </span>
                  )}
                </h1>
              );
            })()}

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.52, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-5 max-w-3xl text-lg sm:text-2xl lg:text-[26px] font-medium tracking-tight text-white/85 text-balance"
            >
              {settings.tagline}
            </motion.p>
          </div>

          {/* Editorial Institutional Charter Strip */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.45, delay: 0.72, ease: [0.16, 1, 0.3, 1] }}
            className="beam-divider-top beam-delay-2 mx-auto mt-auto w-full border-t border-white/10 pt-8 sm:pt-10"
          >
            <div className="grid grid-cols-1 items-start gap-8 md:grid-cols-12 md:gap-0 md:divide-x md:divide-white/10">
              {/* Left Narrative Column */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.78, ease: [0.16, 1, 0.3, 1] }}
                className="md:col-span-7 md:pr-10 text-center md:text-left"
              >
                <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#51C4E5]">
                  Union Mandate
                </p>
                <p className="mt-2.5 text-base sm:text-lg leading-relaxed text-[#C7CED8] max-w-3xl mx-auto md:mx-0">
                  {settings.heroDescription}
                </p>
              </motion.div>

              {/* Right Institutional Identity Column */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.9, ease: [0.16, 1, 0.3, 1] }}
                className="md:col-span-5 md:pl-10 flex flex-col items-center md:items-start text-center md:text-left space-y-2.5"
              >
                <p className="text-xs sm:text-sm font-semibold tracking-wide text-[#51C4E5]">
                  {settings.heroBadgeSubtitle || "Union under SA'ADA"}
                </p>
                <h2 className="text-2xl sm:text-[28px] font-bold tracking-tight text-white">
                  {settings.heroBadgeTitle || "Islamic Da'wa Academy"}
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-[#A9B1BC]">
                  Scholarly Rigor · Purposeful Da&apos;wa · Student Representation
                </p>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
