/**
 * Centralized gig categories for Holler — Fayetteville, NC.
 * Single source of truth: adding a category here adds it to the dashboard, request form, and filters.
 * Organized by group for scrollable filter UX.
 */
export interface Category {
  name: string;
  emoji: string;
  group: 'Home' | 'Personal' | 'Auto & Transport' | 'Professional';
  placeholder: string;
  expectations?: string[];
}

export const CATEGORIES: Category[] = [
  // — Home —
  { 
    name: 'Lawn Care', emoji: '🏡', group: 'Home', placeholder: 'e.g., Front and back yard, please bag the clippings.',
    expectations: ['Helper stays outside', 'No home entry required', 'Payment handled securely in-app']
  },
  { 
    name: 'Cleaning', emoji: '🧹', group: 'Home', placeholder: 'e.g., Deep clean 3BR/2BA for PCS move-out inspection.',
    expectations: ['Specify which rooms need focus', 'Mention if supplies are provided', 'Payment handled securely in-app']
  },
  { 
    name: 'Pressure Washing', emoji: '💦', group: 'Home', placeholder: 'e.g., Driveway and back patio, ~400 sq ft total.',
    expectations: ['Helper stays outside', 'Requires access to your water spigot', 'Payment handled securely in-app']
  },
  { 
    name: 'Assembly', emoji: '🔧', group: 'Home', placeholder: 'e.g., Build IKEA PAX wardrobe and MALM dresser.',
    expectations: ['Please clear space for assembly', 'Helper brings their own tools', 'Payment handled securely in-app']
  },
  { 
    name: 'Junk Removal', emoji: '🗑️', group: 'Home', placeholder: 'e.g., Haul old couch and mattress to the dump.',
    expectations: ['Place items outside/garage if possible', 'Helper handles the heavy hauling', 'Payment handled securely in-app']
  },
  { 
    name: 'Moving Help', emoji: '📦', group: 'Home', placeholder: 'e.g., Need help moving a couch and dresser to a 2nd floor apartment.',
    expectations: ['Be clear about stairs/elevators', 'Helper brings the muscle', 'Payment handled securely in-app']
  },

  // — Personal —
  { 
    name: 'Pet Care', emoji: '🐕', group: 'Personal', placeholder: 'e.g., Walk my two dogs around the block, they are friendly.',
    expectations: ['Meet outside for handoff if preferred', 'Specify any behavioral quirks', 'Payment handled securely in-app']
  },
  { 
    name: 'Tutoring', emoji: '📚', group: 'Personal', placeholder: 'e.g., Algebra II help for 10th grader, twice a week.',
    expectations: ['Can meet at public library or cafe', 'Clear communication on goals', 'Payment handled securely in-app']
  },
  { 
    name: 'Fitness', emoji: '💪', group: 'Personal', placeholder: 'e.g., Personal training session, focus on strength, 1 hour.',
    expectations: ['Meet at public park or your gym', 'Bring your own water', 'Payment handled securely in-app']
  },
  { 
    name: 'Event Help', emoji: '🎉', group: 'Personal', placeholder: 'e.g., Help set up tables and canopy for backyard cookout.',
    expectations: ['Clear directions for setup', 'Helper assists with physical layout', 'Payment handled securely in-app']
  },

  // — Auto & Transport —
  { 
    name: 'Auto Care', emoji: '🚗', group: 'Auto & Transport', placeholder: 'e.g., Full exterior + interior detail for my sedan.',
    expectations: ['Helper stays outside with the vehicle', 'May need access to hose/power', 'Payment handled securely in-app']
  },

  // — Professional —
  { 
    name: 'Tech Help', emoji: '💻', group: 'Professional', placeholder: 'e.g., Set up my new WiFi router and connect 4 smart devices.',
    expectations: ['Clear explanation of the tech issue', 'Supervise while they work', 'Payment handled securely in-app']
  },
  { 
    name: 'Errands', emoji: '📋', group: 'Professional', placeholder: 'e.g., Pick up my prescription from CVS on Bragg Blvd.',
    expectations: ['Clear list of items needed', 'Receipt provided for purchases', 'Payment handled securely in-app']
  },
  { 
    name: 'Other', emoji: '✨', group: 'Professional', placeholder: 'Describe what you need help with...',
    expectations: ['Clear communication sets everyone up for success', 'Payment handled securely in-app']
  },
];

export const CATEGORY_NAMES = CATEGORIES.map(c => c.name);
export const CATEGORY_EMOJI_MAP: Record<string, string> = Object.fromEntries(
  [['All', '🔍'], ...CATEGORIES.map(c => [c.name, c.emoji])]
);
export const CATEGORY_PLACEHOLDER_MAP: Record<string, string> = Object.fromEntries(
  CATEGORIES.map(c => [c.name, c.placeholder])
);
