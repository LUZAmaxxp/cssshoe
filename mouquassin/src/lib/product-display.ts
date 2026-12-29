export interface DisplayName { name: string; variant: string }

const isShouting = (s: string) => /\p{Lu}/u.test(s) && s === s.toLocaleUpperCase();
const calm = (s: string) => (isShouting(s) ? s.toLocaleLowerCase().replace(/(^|[\s'’(])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase()) : s);

/** "LYZANE ESSENTIAL - BLACK" -> { name: "Essential", variant: "Black" }. Only changes how a name is shown, never the stored name. */
export function displayName(raw: string): DisplayName {
  const [head = '', ...tail] = raw.trim().split(/\s+[-–—]\s+/);
  const name = head.replace(/^lyzane\s+/i, '') || head;
  return { name: calm(name), variant: calm(tail.join(' ')) };
}

/** One way to write a price on the whole site. */
export const formatPrice = (mad: number) => `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(mad).replace(/[\u202f\u00a0]/g, ' ')} DH`;
