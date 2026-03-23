export type FavorStatus = 'Created' | 'Open' | 'Scheduled' | 'Requested' | 'Confirmed' | 'Claimed' | 'Check-in' | 'Completed' | 'Paid' | 'Cancelled';

export interface StatusUpdate {
  timestamp: string;
  status: FavorStatus;
  note?: string;
}

export interface Favor {
  id: string;
  askerId: string;
  title: string;
  description: string;
  category: string;
  pay: number;
  location: string;
  status: FavorStatus;
  notifyFavoritesFirst: boolean;
  createdAt: string;
  doerId?: string;
  doerName?: string;
  requestedDoerId?: string;
  statusUpdates: StatusUpdate[];
  allowedTransitions?: string[];
  doerRating?: number;
  askerName?: string;
  askerRating?: number;
  images?: { url: string; role: 'general' | 'before' | 'after'; addedBy: string; addedAt: string }[];
}

export interface User {
  id: string;
  name: string;
  neighborhood: string;
  favorites: string[];
  rating: number;
  isProfessional?: boolean;
  profession?: string;
  bio?: string;
  certificationUrl?: string;
  baseRate?: number;
  portfolioImages?: { url: string; caption?: string; addedAt: string }[];
  trustTags?: Record<string, number>;
  verificationBadges?: { type: string; status: 'pending' | 'verified'; verifiedAt?: string }[];
  isFounderVerified?: boolean;
  emailVerified?: boolean;
  phoneNumber?: string;
  hasCompletedOnboarding?: boolean;
}

export interface Rating {
  favorId: string;
  fromUserId: string;
  toUserId: string;
  score: number;
  timestamp: string;
}

export interface Database {
  users: User[];
  favors: Favor[];
}
