export type SectionKey =
  | 'hero'
  | 'achievements'
  | 'about'
  | 'committee'
  | 'leaders'
  | 'events'
  | 'gallery'
  | 'contact';

export interface SocialLinks {
  instagram?: string;
  twitter?: string;
  linkedin?: string;
  youtube?: string;
}

export interface SiteSettings {
  unionName: string;
  tagline: string;
  heroDescription: string;
  heroBadgeTitle: string;
  heroBadgeSubtitle: string;
  heroBgImage: string;
  logoUrl: string;
  aboutHistory: string;
  aboutVision: string;
  aboutMission: string;
  aboutValues: string;
  aboutImage: string;
  contactEmail: string;
  institutionInfo: string;
  socialLinks: SocialLinks;
  sectionOrder: SectionKey[];
  sectionVisibility: Record<SectionKey, boolean>;
  updatedAt?: string;
}

export interface CommitteeMember {
  id: string;
  fullName: string;
  position: string;
  isPresident: boolean;
  biography: string;
  photoUrl: string;
  socialLinks: SocialLinks;
  displayOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Leader {
  id: string;
  fullName: string;
  position: string;
  departmentClass: string;
  description: string;
  photoUrl: string;
  socialLinks: SocialLinks;
  displayOrder: number;
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface GalleryImage {
  id: string;
  title: string;
  category: string;
  imageUrl: string;
  caption: string;
  displayOrder: number;
  isPublished: boolean;
  createdAt?: string;
}

export interface UnionEvent {
  id: string;
  title: string;
  eventDate: string;
  location: string;
  description: string;
  posterUrl: string;
  status: 'upcoming' | 'completed';
  isPublished: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Achievement {
  id: string;
  metricValue: string;
  title: string;
  description: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
  createdAt?: string;
}

export interface ContactMessage {
  id: string;
  senderName: string;
  senderEmail: string;
  subject: string;
  message: string;
  isRead: boolean;
  createdAt?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  role: 'super_admin' | 'admin' | 'editor';
  createdAt?: string;
}
