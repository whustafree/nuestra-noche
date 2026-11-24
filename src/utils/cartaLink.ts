/** La carta animada vive en un repo público aparte; el código de la app sigue privado. */
export const CARTA_BASE_URL = 'https://whustafree.github.io/nuestra-noche-carta/';

export type CartaPayload = {
  tone: 'romantic' | 'spicy' | 'invite';
  to: string;
  quote: string;
  meta: string;
  sign: string;
};

/** Todo el mensaje viaja dentro del hash: sin base de datos y sin servidor. */
export function buildCartaLink(payload: CartaPayload): string {
  return `${CARTA_BASE_URL}#c=${encodeURIComponent(JSON.stringify(payload))}`;
}
