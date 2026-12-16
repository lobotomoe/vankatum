/**
 * Consonant classes and which consonant runs can close a syllable without a
 * hidden schwa. Shared by the letter-preserving core and the schwa syllabifier.
 * See docs/SPEC.md "Syllable template and sonority".
 */

const GLIDES = new Set("յւ"); // ւ occurs standalone in classical orthography
const LIQUIDS = new Set("րռլ");
const NASALS = new Set("մն");
const FRICATIVES = new Set("վզսժշղխհֆ");

const FRICATIVE = 2;
const NASAL = 3;

/** Sonority, high to low (5 = glide ... 1 = stop/affricate). Expects a lowercase consonant. */
export function sonority(consonant: string): number {
  if (GLIDES.has(consonant)) return 5;
  if (LIQUIDS.has(consonant)) return 4;
  if (NASALS.has(consonant)) return NASAL;
  if (FRICATIVES.has(consonant)) return FRICATIVE;
  return 1;
}

/** Sibilants that cannot share a coda: ժ + շ always take a schwa (երա-ժըշ-տական). */
const isHushPair = (a: string, b: string): boolean => a === "ժ" && b === "շ";

/**
 * Must a schwa be pronounced inside `run`, the consonants left at the line end
 * after a vowel, when `next` opens the next line? A run that rises into a
 * sonorant does (ժողո-վըր-դի), except fricative + մ before a sonorant or վ
 * (կողմ-նակի, կազմ-վել); so does one that rises again after its first pair
 * (հան-գըս-տի). Stops and fricatives side by side do not (օբյեկտ-ներ, էքս-պերտ).
 */
export function hidesSchwa(run: readonly string[], next: string): boolean {
  for (let i = 1; i < run.length; i++) {
    const a = run[i - 1] as string;
    const b = run[i] as string;
    if (isHushPair(a, b)) return true;
    const from = sonority(a);
    const to = sonority(b);
    if (to <= from) continue;
    if (to === FRICATIVE && i === 1) continue;
    if (b === "մ" && from === FRICATIVE && i === run.length - 1 && sonority(next) > 1) continue;
    return true;
  }
  return false;
}
