export const PACK_IDS = [
  'romance',
  'picante',
  'invitaciones',
  'retos',
  'sorpresas',
  'reconciliacion',
] as const;

export type PackId = (typeof PACK_IDS)[number];

export type Tone = 'romantic' | 'spicy' | 'invite' | 'playful' | 'tender';

export interface Postcard {
  id: string;
  pack: PackId;
  text: string;
  tone: Tone;
  premium: boolean;
}

export interface Pack {
  id: PackId;
  name: string;
  count: number;
  premium: boolean;
  icon: 'heart' | 'flame' | 'mail' | 'dice' | 'gift' | 'olive';
}

export interface QuizOption {
  id: string;
  label: string;
  tags: string[];
}

export type QuizCategory = 'gustos' | 'recuerdos' | 'suenos' | 'intimo';

export interface QuizQuestion {
  id: string;
  category: QuizCategory;
  text: string;
  options: QuizOption[];
}

export type Budget = 'bajo' | 'medio' | 'alto';

export interface Gift {
  id: string;
  title: string;
  description: string;
  tags: string[];
  budget: Budget;
}

export interface GiftMatch {
  gift: Gift;
  score: number;
  reason: string;
}

export type Member = 'yo' | 'pareja';

export interface Plan {
  id: string;
  title: string;
  date: string;
  time: string;
  place: string;
  note: string;
  secret: boolean;
  status: 'preparando' | 'pendiente' | 'confirmado';
  createdAt: string;
}

export interface SentPostcard {
  id: string;
  postcardId: string;
  to: string;
  message: string;
  month: string;
  createdAt: string;
}

export interface DailyAnswer {
  date: string;
  questionId: string;
  yo: string | null;
  pareja: string | null;
}
