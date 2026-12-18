import {
  SiteSettings,
  CommitteeMember,
  GalleryImage,
  UnionEvent,
  SectionKey,
} from '../types/union';

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  'hero',
  'about',
  'committee',
  'leaders',
  'events',
  'gallery',
  'contact',
];

export const DEFAULT_SECTION_VISIBILITY: Record<SectionKey, boolean> = {
  hero: true,
  about: true,
  committee: true,
  leaders: true,
  events: true,
  gallery: true,
  contact: true,
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  unionName: 'ZAAD Students Union',
  tagline: "Zeal for Academic Advancement of Da'wa",
  heroDescription:
    "An official student union under SA'ADA at Islamic Da'wa Academy, advancing scholarly rigor, purposeful da'wa, literary culture, and student welfare across every wing.",
  heroBadgeTitle: "Islamic Da'wa Academy",
  heroBadgeSubtitle: "Union under SA'ADA",
  heroBgImage: '',
  logoUrl: '/src/assets/images/zaad-emblem.png',
  aboutHistory:
    "Established under SA'ADA at Islamic Da'wa Academy, ZAAD (Zeal for Academic Advancement of Da'wa) unites students in cultivating academic depth, constructive dialogue, and dedicated service.",
  aboutVision:
    "To nurture principled scholars and thoughtful leaders at Islamic Da'wa Academy who advance knowledge, character, and purposeful da'wa.",
  aboutMission:
    "To foster scholarly inquiry, organize impactful academic and cultural forums under SA'ADA, and support every student's intellectual and spiritual growth.",
  aboutValues:
    'Sincerity, Academic Excellence, Scholarly Brotherhood, Service, and Integrity.',
  aboutImage: '/src/assets/images/zaad-logo-full.png',
  contactEmail: 'zaadstudentsunion@gmail.com',
  institutionInfo: "SA'ADA · Islamic Da'wa Academy",
  socialLinks: {
    instagram: '',
    twitter: '',
    linkedin: '',
    youtube: '',
  },
  sectionOrder: DEFAULT_SECTION_ORDER,
  sectionVisibility: DEFAULT_SECTION_VISIBILITY,
};

export const DEFAULT_COMMITTEE: CommitteeMember[] = [
  {
    id: 'cm-president',
    fullName: 'Union President',
    position: 'President',
    isPresident: true,
    biography:
      "Presides over the ZAAD executive council under SA'ADA and represents the student body across academic and institutional forums at Islamic Da'wa Academy.",
    photoUrl: '/assets/aistudio/WhatsApp_Image_2026-11-24_at_11.03.51_AM__1__55dc6938.jpeg',
    socialLinks: {},
    displayOrder: 1,
    isPublished: true,
  },
  {
    id: 'cm-vp',
    fullName: 'Vice President',
    position: 'Vice President',
    isPresident: false,
    biography:
      'Supports executive governance, coordinates inter-wing academic initiatives, and oversees student welfare programs across the academy.',
    photoUrl: '',
    socialLinks: {},
    displayOrder: 2,
    isPublished: true,
  },
  {
    id: 'cm-gs',
    fullName: 'General Secretary',
    position: 'General Secretary',
    isPresident: false,
    biography:
      "Coordinates ZAAD administration, official records, council agendas, and collaboration with SA'ADA leadership.",
    photoUrl: '',
    socialLinks: {},
    displayOrder: 3,
    isPublished: true,
  },
  {
    id: 'cm-js',
    fullName: 'Joint Secretary',
    position: 'Joint Secretary',
    isPresident: false,
    biography:
      "Facilitates program logistics, student communications, and outreach across class representatives at Islamic Da'wa Academy.",
    photoUrl: '',
    socialLinks: {},
    displayOrder: 4,
    isPublished: true,
  },
  {
    id: 'cm-treasurer',
    fullName: 'Treasurer',
    position: 'Treasurer',
    isPresident: false,
    biography:
      'Manages union allocations, program budgets, and transparent financial stewardship for all ZAAD activities.',
    photoUrl: '',
    socialLinks: {},
    displayOrder: 5,
    isPublished: true,
  },
];

export const DEFAULT_EVENTS: UnionEvent[] = [
  {
    id: 'event-1',
    title: "ZAAD Annual Academic & Da'wa Summit",
    eventDate: '2026-12-10',
    location: "Main Auditorium, Islamic Da'wa Academy",
    description:
      "Flagship gathering under SA'ADA uniting student leaders, faculty mentors, and academic coordinators to chart the term's scholarly roadmap.",
    posterUrl: '/src/assets/images/zaad-logo-full.png',
    status: 'upcoming',
    isPublished: true,
  },
  {
    id: 'event-2',
    title: 'ZAAD Union Inauguration Ceremony',
    eventDate: '2026-10-15',
    location: 'Academy Conference Hall',
    description:
      "Formal induction of the ZAAD executive committee under SA'ADA at Islamic Da'wa Academy.",
    posterUrl: '/src/assets/images/zaad-emblem.png',
    status: 'completed',
    isPublished: true,
  },
];

export const DEFAULT_GALLERY: GalleryImage[] = [
  {
    id: 'gal-1',
    title: 'ZAAD Official Emblem',
    category: 'Branding',
    imageUrl: '/src/assets/images/zaad-emblem.png',
    caption: "Official emblem of ZAAD Students Union under SA'ADA.",
    displayOrder: 1,
    isPublished: true,
  },
  {
    id: 'gal-2',
    title: 'ZAAD Students Union Identity',
    category: 'Branding',
    imageUrl: '/src/assets/images/zaad-logo-full.png',
    caption: "Zeal for Academic Advancement of Da'wa at Islamic Da'wa Academy.",
    displayOrder: 2,
    isPublished: true,
  },
];
