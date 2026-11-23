import type { PackId } from './types';

export const colors = {
  ink: '#0E0B0C',
  surface: '#171112',
  surfaceAlt: '#1D1315',
  wine: '#6B1F2A',
  wineDeep: '#4A141C',
  gold: '#C9A227',
  goldSoft: 'rgba(201,162,39,0.22)',
  cream: '#F3E9DC',
  creamDim: 'rgba(243,233,220,0.62)',
  creamFaint: 'rgba(243,233,220,0.38)',
  spice: '#E0554B',
  line: 'rgba(243,233,220,0.12)',
} as const;

export const packColors: Record<PackId, string> = {
  romance: colors.gold,
  picante: colors.spice,
  invitaciones: '#D8B45A',
  retos: '#C98F4A',
  sorpresas: '#B8896B',
  reconciliacion: '#9CA98A',
};

export const spacing = { xs: 6, sm: 10, md: 16, lg: 24, xl: 32 } as const;

export const font = {
  display: 'CormorantGaramond',
  body: 'Inter',
} as const;

export const FREE_POSTCARDS_PER_MONTH = 3;
