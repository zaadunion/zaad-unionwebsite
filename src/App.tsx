import { useState, useEffect, useCallback } from 'react';
import { Loader2 } from 'lucide-react';
import { MotionConfig } from 'motion/react';
import { fetchPublicUnionData, PublicUnionData } from '@/src/lib/unionStore';
import { SectionKey } from '@/src/types/union';
import { DEFAULT_SECTION_ORDER } from '@/src/lib/defaults';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { HeroSection } from '@/src/components/sections/HeroSection';
import { AboutSection } from '@/src/components/sections/AboutSection';
import { CommitteeSection } from '@/src/components/sections/CommitteeSection';
import { LeadersSection } from '@/src/components/sections/LeadersSection';
import { EventsSection } from '@/src/components/sections/EventsSection';
import { GallerySection } from '@/src/components/sections/GallerySection';
import { ContactFooterSection } from '@/src/components/sections/ContactFooterSection';
import { AmbientParticles } from '@/src/components/AmbientParticles';
import { CustomCursor } from '@/src/components/CustomCursor';
import { EntranceSplash } from '@/src/components/EntranceSplash';
import { AdminLogin } from '@/src/components/admin/AdminLogin';
import { AdminDashboard } from '@/src/components/admin/AdminDashboard';
import { SeoHead } from '@/src/components/SeoHead';

function isAutomatedCrawler(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (navigator.webdriver) return true;
  return /bot|crawler|spider|lighthouse|pagespeed|gtmetrix|slurp|bingpreview/i.test(
    navigator.userAgent || ''
  );
}

function getCurrentRoute() {
  const path = window.location.pathname;
  const params = new URLSearchParams(window.location.search);
  return {
    path,
    preview: params.get('preview') === '1',
  };
}

function UnionApp() {
  const [route, setRoute] = useState(getCurrentRoute);
  const [adminSessionToken, setAdminSessionToken] = useState<string | null>(null);
  const [publicData, setPublicData] = useState<PublicUnionData | null>(null);
  const [loadingPublic, setLoadingPublic] = useState(true);
  const [publicError, setPublicError] = useState<string | null>(null);
  const [showEntrance, setShowEntrance] = useState(
    () =>
      !getCurrentRoute().path.startsWith('/admin') &&
      !getCurrentRoute().preview &&
      !isAutomatedCrawler()
  );

  const navigate = useCallback((to: string) => {
    window.history.pushState({}, '', to);
    setRoute(getCurrentRoute());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setRoute(getCurrentRoute());
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadPublic = useCallback(async () => {
    if (route.path.startsWith('/admin')) return;
    setLoadingPublic(true);
    setPublicError(null);
    try {
      const data = await fetchPublicUnionData(route.preview, adminSessionToken);
      setPublicData(data);
    } catch (err) {
      setPublicError(
        err instanceof Error ? err.message : 'Unable to load union content right now.'
      );
    } finally {
      setLoadingPublic(false);
    }
  }, [route.path, route.preview, adminSessionToken]);

  useEffect(() => {
    void loadPublic();
  }, [loadPublic]);

  const isEntranceActive = !route.path.startsWith('/admin') && !publicError && showEntrance;

  const renderContent = () => {
    // Single Unified Password-Authenticated Admin Route
    if (route.path.startsWith('/admin')) {
      if (!adminSessionToken || route.path === '/admin/login') {
        return (
          <AdminLogin
            onPasscodeSuccess={(token) => {
              setAdminSessionToken(token);
              navigate('/admin');
            }}
            onNavigateHome={() => navigate('/')}
          />
        );
      }

      return (
        <AdminDashboard
          adminSessionToken={adminSessionToken}
          onSessionTokenUpdated={(token) => setAdminSessionToken(token)}
          onNavigate={navigate}
          onSignedOut={() => {
            setAdminSessionToken(null);
            navigate('/admin/login');
          }}
        />
      );
    }

    // Public Homepage
    if (publicError) {
      return (
      <div className="flex min-h-screen items-center justify-center bg-[#071124] px-6 text-white">
        <div className="glass-panel max-w-md rounded-3xl p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-bold text-white">ZAAD Students Union</h1>
          <p className="text-xs text-[#BDBDBD] leading-relaxed">{publicError}</p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => void loadPublic()}
              className="rounded-full bg-saath-gradient px-5 py-2 text-xs font-semibold text-white hover:opacity-90 transition"
            >
              Retry
            </button>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="rounded-full border border-white/15 px-5 py-2 text-xs font-semibold text-[#BDBDBD] hover:text-white transition"
            >
              Admin Portal
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (loadingPublic || !publicData) {
    return (
      <>
        {showEntrance && (
          <EntranceSplash ready={false} onComplete={() => setShowEntrance(false)} />
        )}
        <div className="flex min-h-screen items-center justify-center bg-[#071124] text-white">
          <div className="flex items-center gap-3 text-sm text-[#BDBDBD]">
            <Loader2 className="h-5 w-5 animate-spin text-[#51C4E5]" />
            Loading ZAAD Students Union...
          </div>
        </div>
      </>
    );
  }

  const { settings, committee, gallery, events, isPreviewMode } = publicData;
  const order: SectionKey[] = settings.sectionOrder?.length
    ? settings.sectionOrder
    : DEFAULT_SECTION_ORDER;
  const vis = settings.sectionVisibility || {};
  const mainSections = order.filter((k) => k !== 'contact');
  const showContactFooter = order.includes('contact') && vis.contact !== false;

  return (
    <div className="relative min-h-screen bg-[#071124] text-white">
      {showEntrance && (
        <EntranceSplash
          ready={!loadingPublic && Boolean(publicData)}
          onComplete={() => setShowEntrance(false)}
        />
      )}
      <AmbientParticles />
      {isPreviewMode && (
        <div className="sticky top-0 z-50 flex flex-wrap items-center justify-center gap-4 bg-saath-gradient px-4 py-2 text-xs font-semibold text-white shadow-lg">
          <span>Draft Preview Mode — Showing Unpublished Settings</span>
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="rounded-full bg-[#071124]/30 px-3 py-1 hover:bg-[#071124]/50 transition"
          >
            Return to Admin
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="rounded-full bg-white/20 px-3 py-1 hover:bg-white/30 transition"
          >
            Exit Preview
          </button>
        </div>
      )}

      <main>
        {mainSections.map((key) => {
          if (vis[key] === false) return null;
          switch (key) {
            case 'hero':
              return <HeroSection key="hero" settings={settings} />;
            case 'about':
              return <AboutSection key="about" settings={settings} />;
            case 'committee':
              return <CommitteeSection key="committee" members={committee} />;
            case 'leaders':
              return <LeadersSection key="leaders" />;
            case 'events':
              return <EventsSection key="events" events={events} />;
            case 'gallery':
              return <GallerySection key="gallery" images={gallery} />;
            default:
              return null;
          }
        })}
      </main>

      {showContactFooter && (
        <ContactFooterSection
          key="contact"
          settings={settings}
          onNavigate={navigate}
        />
      )}
      </div>
    );
  };

  return (
    <>
      <SeoHead
        routePath={route.path}
        isPreviewMode={route.preview}
        publicData={publicData}
      />
      <CustomCursor hidden={isEntranceActive} />
      {renderContent()}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <UnionApp />
      </MotionConfig>
    </ErrorBoundary>
  );
}
