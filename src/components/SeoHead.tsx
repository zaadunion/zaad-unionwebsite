import { useEffect } from 'react';
import { PublicUnionData } from '@/src/lib/unionStore';
import { sanitizeUrl } from '@/src/lib/validation';

interface SeoHeadProps {
  routePath: string;
  isPreviewMode: boolean;
  publicData: PublicUnionData | null;
}

const DEFAULT_SEO_IMAGE_PATH = '/assets/aistudio/Zaad-removebg-preview_94349395.png';

function setMetaTag(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.head.querySelector(`meta[${attrName}="${attrValue}"]`) as HTMLMetaElement | null;
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let el = document.head.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function toAbsoluteUrl(urlOrPath: string, origin: string): string {
  const clean = urlOrPath.trim();
  if (!clean) return `${origin}${DEFAULT_SEO_IMAGE_PATH}`;
  if (/^https?:\/\//i.test(clean)) return clean;
  if (clean.startsWith('/')) return `${origin}${clean}`;
  return `${origin}/${clean}`;
}

function clampSeoText(text: string, maxLen: number): string {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (normalized.length <= maxLen) return normalized;
  return `${normalized.slice(0, maxLen - 1).trimEnd()}…`;
}

export function SeoHead({ routePath, isPreviewMode, publicData }: SeoHeadProps) {
  useEffect(() => {
    const origin = window.location.origin;
    const isAdminRoute = routePath.startsWith('/admin');

    if (isAdminRoute || isPreviewMode) {
      document.title = isAdminRoute
        ? 'Admin Portal – ZAAD Students Union'
        : 'Draft Preview – ZAAD Students Union';
      setMetaTag('name', 'robots', 'noindex, nofollow');
      setCanonicalLink(`${origin}${routePath}`);
      return;
    }

    const settings = publicData?.settings;
    const unionName = settings?.unionName?.trim() || 'ZAAD Students Union';
    const academy = settings?.heroBadgeTitle?.trim() || "Islamic Da'wa Academy";
    const tagline = settings?.tagline?.trim() || "Zeal for Academic Advancement of Da'wa";
    const rawDesc =
      settings?.heroDescription?.trim() ||
      `Explore ${unionName} (${tagline}) under SA'ADA at ${academy}—committee, events, and campus life.`;

    const pageTitle = clampSeoText(`${unionName} – ${academy} | SA'ADA`, 65);
    const metaDesc = clampSeoText(rawDesc, 158);
    const canonicalUrl = `${origin}/`;

    const preferredImg =
      sanitizeUrl(settings?.heroBgImage) ||
      sanitizeUrl(settings?.aboutImage) ||
      sanitizeUrl(settings?.logoUrl) ||
      DEFAULT_SEO_IMAGE_PATH;
    const absoluteImg = toAbsoluteUrl(preferredImg, origin);
    const logoAbsolute = toAbsoluteUrl(
      sanitizeUrl(settings?.logoUrl) || DEFAULT_SEO_IMAGE_PATH,
      origin
    );

    document.title = pageTitle;
    setMetaTag(
      'name',
      'robots',
      'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
    );
    setMetaTag('name', 'description', metaDesc);
    setCanonicalLink(canonicalUrl);

    setMetaTag('property', 'og:type', 'website');
    setMetaTag('property', 'og:site_name', unionName);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:title', pageTitle);
    setMetaTag('property', 'og:description', metaDesc);
    setMetaTag('property', 'og:image', absoluteImg);

    setMetaTag('name', 'twitter:card', 'summary_large_image');
    setMetaTag('name', 'twitter:title', pageTitle);
    setMetaTag('name', 'twitter:description', metaDesc);
    setMetaTag('name', 'twitter:image', absoluteImg);

    const sameAs = Object.values(settings?.socialLinks || {})
      .map((u) => sanitizeUrl(u))
      .filter(Boolean);

    const organizationNode: Record<string, unknown> = {
      '@type': 'EducationalOrganization',
      '@id': `${origin}/#organization`,
      name: unionName,
      alternateName: 'ZAAD',
      description: metaDesc,
      url: canonicalUrl,
      logo: logoAbsolute,
      parentOrganization: {
        '@type': 'EducationalOrganization',
        name: academy,
        url: 'https://dawaacademy.in',
      },
    };
    if (settings?.contactEmail) {
      organizationNode.email = settings.contactEmail;
    }
    if (sameAs.length > 0) {
      organizationNode.sameAs = sameAs;
    }
    if (publicData?.committee?.length) {
      organizationNode.member = publicData.committee.slice(0, 12).map((c) => ({
        '@type': 'Person',
        name: c.fullName,
        jobTitle: c.position,
      }));
    }

    const websiteNode = {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      name: unionName,
      url: canonicalUrl,
      description: metaDesc,
      publisher: { '@id': `${origin}/#organization` },
    };

    const eventNodes = (publicData?.events || []).slice(0, 10).map((ev) => ({
      '@type': 'Event',
      name: ev.title,
      startDate: ev.eventDate,
      description: ev.description,
      eventStatus:
        ev.status === 'completed'
          ? 'https://schema.org/EventScheduled'
          : 'https://schema.org/EventScheduled',
      location: {
        '@type': 'Place',
        name: ev.location || academy,
      },
      organizer: { '@id': `${origin}/#organization` },
      ...(sanitizeUrl(ev.posterUrl)
        ? { image: toAbsoluteUrl(sanitizeUrl(ev.posterUrl), origin) }
        : {}),
    }));

    const structuredData = {
      '@context': 'https://schema.org',
      '@graph': [organizationNode, websiteNode, ...eventNodes],
    };

    let ldScript = document.getElementById('zaad-jsonld') as HTMLScriptElement | null;
    if (!ldScript) {
      ldScript = document.createElement('script');
      ldScript.id = 'zaad-jsonld';
      ldScript.type = 'application/ld+json';
      document.head.appendChild(ldScript);
    }
    ldScript.textContent = JSON.stringify(structuredData);
  }, [routePath, isPreviewMode, publicData]);

  return null;
}
