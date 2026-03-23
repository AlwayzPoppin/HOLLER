/** Trust tags that neighbors can award each other after completing tasks */
export const TRUST_TAGS = [
  { key: 'punctual', label: 'Punctual', icon: 'schedule', emoji: '⏰' },
  { key: 'respectful', label: 'Respectful of Property', icon: 'home', emoji: '🏠' },
  { key: 'follows_instructions', label: 'Followed Instructions', icon: 'checklist', emoji: '📋' },
  { key: 'safe_for_families', label: 'Safe for Families', icon: 'family_restroom', emoji: '👨‍👩‍👧' },
  { key: 'great_communicator', label: 'Great Communicator', icon: 'chat', emoji: '💬' },
  { key: 'went_above_beyond', label: 'Went Above & Beyond', icon: 'star', emoji: '🌟' },
  { key: 'fast_worker', label: 'Fast Worker', icon: 'bolt', emoji: '⚡' },
  { key: 'friendly', label: 'Friendly & Personable', icon: 'sentiment_satisfied', emoji: '😊' },
] as const;

/** Verification badge types for community trust */
export const VERIFICATION_BADGES = [
  {
    type: 'liberty',
    label: 'Military / Veteran',
    shortLabel: 'Liberty',
    icon: 'military_tech',
    color: 'from-green-700 to-green-900',
    bgColor: 'bg-green-50',
    borderColor: 'border-green-200',
    textColor: 'text-green-700',
    description: 'Active duty, veteran, or military family (verified via .mil email or redacted ID)',
  },
  {
    type: 'student',
    label: 'College Student',
    shortLabel: 'Student',
    icon: 'school',
    color: 'from-blue-600 to-indigo-700',
    bgColor: 'bg-blue-50',
    borderColor: 'border-blue-200',
    textColor: 'text-blue-700',
    description: 'FSU or Methodist University student (verified via .edu email)',
  },
  {
    type: 'local_pro',
    label: 'Established Local Pro',
    shortLabel: 'Local Pro',
    icon: 'storefront',
    color: 'from-amber-500 to-orange-600',
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-200',
    textColor: 'text-amber-700',
    description: 'Local business with 2+ years of history (verified via business page or license)',
  },
] as const;

export type TrustTagKey = typeof TRUST_TAGS[number]['key'];
export type BadgeType = typeof VERIFICATION_BADGES[number]['type'];
