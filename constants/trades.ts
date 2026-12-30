import type Ionicons from '@expo/vector-icons/Ionicons';

type Icon = keyof typeof Ionicons.glyphMap;

// Every kind of work, once: the server's code, the name people see, and an icon for listings without a photo.
export const TRADE_LIST: { slug: string; name: string; icon: Icon }[] = [
  { slug: 'design', name: 'Design', icon: 'color-palette' },
  { slug: 'development', name: 'Development', icon: 'code-slash' },
  { slug: 'writing', name: 'Writing', icon: 'create' },
  { slug: 'tutoring', name: 'Tutoring', icon: 'school' },
  { slug: 'marketing', name: 'Marketing', icon: 'megaphone' },
  { slug: 'business_support', name: 'Business Support', icon: 'briefcase' },
  { slug: 'home_repairs', name: 'Home Repairs', icon: 'hammer' },
  { slug: 'cleaning', name: 'Cleaning', icon: 'water' },
  { slug: 'construction', name: 'Construction', icon: 'construct' },
  { slug: 'automotive', name: 'Automotive', icon: 'car' },
  { slug: 'beauty_fashion', name: 'Beauty & Fashion', icon: 'cut' },
  { slug: 'events', name: 'Events', icon: 'musical-notes' },
  { slug: 'transport_errands', name: 'Transport & Errands', icon: 'bicycle' },
  { slug: 'health_fitness', name: 'Health & Fitness', icon: 'barbell' },
  { slug: 'other', name: 'Other', icon: 'ellipsis-horizontal' },
];

export const tradeName = (slug?: string | null) => TRADE_LIST.find((t) => t.slug === slug)?.name ?? (slug ?? '').replace(/_/g, ' ');
export const tradeIcon = (slug?: string | null): Icon => TRADE_LIST.find((t) => t.slug === slug)?.icon ?? 'hammer';
