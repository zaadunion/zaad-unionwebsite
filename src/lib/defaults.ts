import {
  SiteSettings,
  CommitteeMember,
  Leader,
  GalleryImage,
  UnionEvent,
  Achievement,
  SectionKey,
} from '../types/union';

export const DEFAULT_SECTION_ORDER: SectionKey[] = [
  'hero',
  'achievements',
  'about',
  'committee',
  'leaders',
  'events',
  'gallery',
  'contact',
];

export const DEFAULT_SECTION_VISIBILITY: Record<SectionKey, boolean> = {
  hero: true,
  achievements: true,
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
  heroBgImage: '/assets/aistudio/ZAAD_UNIONingrutaion_36fd60a2.png',
  logoUrl: '',
  aboutHistory:
    "Established under SA'ADA at Islamic Da'wa Academy, ZAAD (Zeal for Academic Advancement of Da'wa) unites students in cultivating academic depth, constructive dialogue, and dedicated service.",
  aboutVision:
    "To nurture principled scholars and thoughtful leaders at Islamic Da'wa Academy who advance knowledge, character, and purposeful da'wa.",
  aboutMission:
    "To foster scholarly inquiry, organize impactful academic and cultural forums under SA'ADA, and support every student's intellectual and spiritual growth.",
  aboutValues:
    "Sincerity, Academic Excellence, Scholarly Brotherhood, Service, and Integrity.",
  aboutImage: '/src/assets/images/about_union_collab_1795580680023.jpg',
  contactEmail: 'contact@zaad-saada.org',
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

export const DEFAULT_ACHIEVEMENTS: Achievement[] = [
  {
    id: 'ach-1',
    metricValue: '100%',
    title: 'Student Representation',
    description: "Active representation across all classes and wings under SA'ADA.",
    category: 'Governance',
    displayOrder: 1,
    isPublished: true,
  },
  {
    id: 'ach-2',
    metricValue: '12+',
    title: 'Academic Circles',
    description: 'Study circles, research seminars, and scholarly mentorship sessions.',
    category: 'Academics',
    displayOrder: 2,
    isPublished: true,
  },
  {
    id: 'ach-3',
    metricValue: '08+',
    title: "Da'wa & Literary Programs",
    description: 'Oratory platforms, literary showcases, and community outreach drives.',
    category: "Da'wa & Culture",
    displayOrder: 3,
    isPublished: true,
  },
  {
    id: 'ach-4',
    metricValue: '24/7',
    title: 'Student Welfare Desk',
    description: 'Dedicated peer support connecting academy students with union leadership.',
    category: 'Welfare',
    displayOrder: 4,
    isPublished: true,
  },
];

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

export const DEFAULT_LEADERS: Leader[] = [
  {
    id: 'leader-1',
    fullName: 'Academic Wing Convener',
    position: 'Academic Secretary',
    departmentClass: "Academic Wing · Islamic Da'wa Academy",
    description: 'Coordinates study circles, scholarly workshops, and academic mentorship for students.',
    photoUrl: '',
    socialLinks: {},
    displayOrder: 1,
    isPublished: true,
  },
  {
    id: 'leader-2',
    fullName: "Da'wa & Literary Convener",
    position: "Da'wa & Literary Secretary",
    departmentClass: "Da'wa Wing · SA'ADA",
    description: 'Organizes oratory forums, Islamic discourse sessions, and literary publications.',
    photoUrl: '',
    socialLinks: {},
    displayOrder: 2,
    isPublished: true,
  },
  {
    id: 'leader-3',
    fullName: 'Cultural & Welfare Lead',
    position: 'Welfare & Cultural Coordinator',
    departmentClass: "Campus Life · Islamic Da'wa Academy",
    description: 'Leads student welfare initiatives, campus programs, and community engagement.',
    photoUrl: '',
    socialLinks: {},
    displayOrder: 3,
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
    posterUrl: '/src/assets/images/event_leadership_summit_1795580680114.jpg',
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
    posterUrl: '/src/assets/images/about_union_collab_1795580680023.jpg',
    status: 'completed',
    isPublished: true,
  },
];

export const DEFAULT_GALLERY: GalleryImage[] = [
  {
    id: 'gal-1',
    title: "Islamic Da'wa Academy Pavilion",
    category: 'Campus',
    imageUrl: '/src/assets/images/hero_union_campus_1795580680577.jpg',
    caption: 'Academy grounds and collaborative student learning spaces.',
    displayOrder: 1,
    isPublished: true,
  },
  {
    id: 'gal-2',
    title: 'ZAAD Executive Council Session',
    category: 'Meetings',
    imageUrl: '/src/assets/images/about_union_collab_1795580680023.jpg',
    caption: "Committee strategy and planning session under SA'ADA.",
    displayOrder: 2,
    isPublished: true,
  },
  {
    id: 'gal-3',
    title: 'ZAAD Inauguration Emblem',
    category: 'Events',
    imageUrl: '/src/assets/images/event_leadership_summit_1795580680114.jpg',
    caption: "Official visual highlight for ZAAD Students Union under SA'ADA.",
    displayOrder: 3,
    isPublished: true,
  },
];

/**
 * Legacy SAATH starter strings used to detect uncustomized starter defaults
 * so they can be cleanly upgraded to ZAAD / SA'ADA / Islamic Da'wa Academy copy.
 */
export const LEGACY_SAATH_SETTINGS: Partial<Record<keyof SiteSettings, string[]>> = {
  unionName: ['SAATH STUDENTS UNION', 'ZAAD STUDENTS UNION'],
  tagline: ['Together We Lead, Together We Grow.'],
  heroDescription: [
    'A unified class student council committed to collaborative governance, academic progression, cultural vitality, and student welfare across every wing.',
  ],
  heroBadgeTitle: ['Student Governance'],
  heroBadgeSubtitle: ['Class Union Portal'],
  aboutHistory: [
    'Founded to give every class member a clear, accountable voice, SAATH STUDENTS UNION coordinates academic forums, cultural programs, and peer support initiatives. Update this history anytime from the Admin Dashboard.',
  ],
  aboutVision: [
    'To cultivate an inclusive, progressive, and intellectually vibrant student community led with integrity and purpose.',
  ],
  aboutMission: [
    'To represent student priorities transparently, organize impactful learning and cultural initiatives, and build lasting solidarity.',
  ],
  aboutValues: [
    'Unity, Integrity, Academic Excellence, Accountability, and Mutual Respect.',
  ],
  contactEmail: ['contact@saath-union.example'],
  institutionInfo: ['Campus / Institution Name (Editable in Admin Dashboard)'],
};

export const LEGACY_ACHIEVEMENTS_BY_ID: Record<
  string,
  Partial<Record<'title' | 'description' | 'category', string>>
> = {
  'ach-1': {
    description: 'Open representation for every wing and class representative.',
  },
  'ach-2': {
    title: 'Academic Forums',
    description: 'Peer mentoring circles, seminars, and skill-building workshops.',
  },
  'ach-3': {
    title: 'Cultural Initiatives',
    description: 'Annual union gatherings, arts showcases, and community drives.',
    category: 'Culture',
  },
  'ach-4': {
    description: 'Responsive support channel connecting students with leadership.',
  },
};

export const LEGACY_COMMITTEE_BY_ID: Record<
  string,
  Partial<Record<'fullName' | 'biography', string>>
> = {
  'cm-president': {
    fullName: 'Union President (Editable)',
    biography:
      'Presides over the executive council and represents SAATH STUDENTS UNION across academic and institutional forums. Edit this profile, upload a portrait, and add social links from the Admin Dashboard.',
  },
  'cm-vp': {
    fullName: 'Vice President (Editable)',
    biography:
      'Supports executive governance, coordinates inter-wing programs, and oversees student welfare initiatives.',
  },
  'cm-gs': {
    fullName: 'General Secretary (Editable)',
    biography:
      'Manages union administration, official records, meeting agendas, and inter-committee coordination.',
  },
  'cm-js': {
    fullName: 'Joint Secretary (Editable)',
    biography:
      'Coordinates student event logistics, communications, and outreach across class representatives.',
  },
  'cm-treasurer': {
    fullName: 'Treasurer (Editable)',
    biography:
      'Stewards union budgets, event allocations, and transparent financial reporting for all activities.',
  },
};

export const LEGACY_LEADERS_BY_ID: Record<
  string,
  Partial<Record<'fullName' | 'position' | 'departmentClass' | 'description', string>>
> = {
  'leader-1': {
    fullName: 'Academic Wing Coordinator (Editable)',
    departmentClass: 'Class / Wing Placeholder',
    description: 'Organizes peer study circles, resource libraries, and academic mentorship.',
  },
  'leader-2': {
    fullName: 'Cultural Wing Coordinator (Editable)',
    position: 'Cultural Secretary',
    departmentClass: 'Class / Wing Placeholder',
    description: 'Curates student arts, literary meets, and campus cultural celebrations.',
  },
  'leader-3': {
    fullName: 'Sports & Wellness Lead (Editable)',
    position: 'Sports Coordinator',
    departmentClass: 'Class / Wing Placeholder',
    description: 'Leads intramural tournaments, athletic training, and student wellness drives.',
  },
};

export const LEGACY_EVENTS_BY_ID: Record<
  string,
  Partial<Record<'title' | 'location' | 'description', string>>
> = {
  'event-1': {
    title: 'Annual Student Leadership Summit (Editable)',
    location: 'Main Auditorium (Editable)',
    description:
      'Opening assembly uniting class leaders, academic coordinators, and union members to plan the upcoming semester roadmap.',
  },
  'event-2': {
    title: 'Union Inauguration & Orientation (Editable)',
    location: 'Union Conference Hall (Editable)',
    description:
      'Formal induction of the elected committee and orientation for new student representatives.',
  },
};

export const LEGACY_GALLERY_BY_ID: Record<
  string,
  Partial<Record<'title' | 'caption', string>>
> = {
  'gal-1': {
    title: 'Union Pavilion Architecture',
    caption: 'Replace or add real union event photographs via the Admin Media Gallery.',
  },
  'gal-2': {
    title: 'Executive Council Hall',
    caption: 'Committee strategy and planning workspace.',
  },
  'gal-3': {
    title: 'Leadership Summit Visual',
    caption: 'Annual SAATH union summit theme emblem.',
  },
};
