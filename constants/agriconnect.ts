/** AgriConnect Smart — aligned with hackathon-chain-and-brain web app */

export const AgriColors = {
  primary: '#059669',
  primaryDark: '#047857',
  primaryMuted: '#ecfdf5',
  text: '#0f172a',
  textSecondary: '#64748b',
  border: '#e2e8f0',
  background: '#ffffff',
  surface: '#f8fafc',
  warning: '#d97706',
  good: '#059669',
};

export type MockListing = {
  id: string;
  title: string;
  biomass_type: string;
  location: string;
  quantity_kg: number;
  price_per_kg: number;
  predicted_label: 'Excellent' | 'Very Good' | 'Good';
  image_url: string;
  verified: boolean;
};

export const MOCK_LISTINGS: MockListing[] = [
  {
    id: '1',
    title: 'Wheat Straw',
    biomass_type: 'Cereal residue',
    location: 'Sfax',
    quantity_kg: 12000,
    price_per_kg: 0.35,
    predicted_label: 'Excellent',
    image_url: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=400&q=80',
    verified: true,
  },
  {
    id: '2',
    title: 'Olive Pruning Residue',
    biomass_type: 'Prunings',
    location: 'Sfax',
    quantity_kg: 8500,
    price_per_kg: 0.42,
    predicted_label: 'Very Good',
    image_url: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=400&q=80',
    verified: true,
  },
  {
    id: '3',
    title: 'Corn Stover',
    biomass_type: 'Cereal residue',
    location: 'Kairouan',
    quantity_kg: 6000,
    price_per_kg: 0.29,
    predicted_label: 'Very Good',
    image_url: 'https://images.unsplash.com/photo-1625246333195-78d9c38ad449?auto=format&fit=crop&w=400&q=80',
    verified: true,
  },
];

export const HOME_STATS = [
  { label: 'Biomass Listed', value: '12,000 kg' },
  { label: 'Active Buyers', value: '38' },
  { label: 'Verified Lots', value: '156' },
  { label: 'Carbon Saved', value: '1.2 tCO2' },
] as const;

export const ROLE_TILES = [
  { key: 'farmer', title: 'Farmer', subtitle: 'Sell biomass', icon: 'leaf' as const },
  { key: 'buyer', title: 'Buyer', subtitle: 'Find biomass', icon: 'cart' as const },
  { key: 'processor', title: 'Processor', subtitle: 'Source & process', icon: 'construct' as const },
  { key: 'transporter', title: 'Transporter', subtitle: 'Deliver & earn', icon: 'car' as const },
];

export const HERO_IMAGE =
  'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=1200&q=80';
