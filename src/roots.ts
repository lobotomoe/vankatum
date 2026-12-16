/**
 * Roots that open on two consonants with a hidden schwa between them (գլուխ
 * /gə.lukh/, դրել, թուղթ -> թղթ-), and where such a root starts inside a word.
 *
 * RA order N 22-Ն, rule 3 (docs/SPEC.md "Compounds and prefixes"): a compound or
 * prefixed word may be divided at the root, and the root's hidden ը is then not
 * written: դարա-գլուխ, ան-վնաս, հաշվե-տվություն. The letter rule alone would cut
 * the root's first syllable in two (*դարագ-լուխ), and nothing in the letters
 * tells դարա-գլուխ from վագ-րեր, so the roots are listed.
 *
 * The list is checked against the manual line breaks and the vocabulary of the
 * ARLIS corpus; see docs/SOURCES.md for the method and the counts.
 */

/** Openings of roots recognised after a linking vowel or a listed prefix. */
const ROOTS = `
  բժիշկ բժշկ բլիթ բլոկ բլուր բնագ բնակ բնութ բնույթ բջիջ բջջ
  գծ գլխ գլուխ գնահ գնաց գնդակ գնդապ գնորդ գրա գրե գրի գրկ գրմ գրո գրպ գրվ գրու գրք
  դպրոց դրամ դրան դրել դրեց դրի դրմ դրո դրու դրվ դրած դրյ դրակ
  զննում զննմ զննե զննո զրահ զրկ զրույց զրուց
  թթու թթվ թղթ թվագր թվանշ թվայ թվեր
  լցակայ լցավոր լցոնմ լցոնո
  խմբ խնայ խնդիր խնդր խնձոր խնջույք խցիկ
  ծխախոտ ծնունդ ծննդ ծրագիր ծրագր
  կղզ կղեր կշիռ կշռ կտուց կրթ կրճատ կրպակ
  ձգել ձգվ ձգմ ձգո ձգում
  ճշգր ճշտ
  մթեր մշակ մշտ մրցակ մրցում մրցույթ մրցութ մտած
  նկար նմուշ նշան նպաստ նպատակ նվագ նվաճ
  շղթ շնորհ շրջ
  պղինձ պղնձ պնակ պնդ պսակ պտղ պտուղ պտույտ
  ջրա ջրե ջրի ջրմ ջրո ջրհ
  սննդ սնունդ սնկ սրահ սրտ սղոց
  վթար վճար վճիռ վճռ վնաս վտանգ
  տնակ տնտես տնօր տպագր տպարան
  փրկ քննա քննե քննի քննո քննվ քվեար քրեակ քրեադ
  հսկ հրահ հրատ հրապ հրավ հրդ հրշ հռչակ
`;

/**
 * Compounds whose second root is too short or too ambiguous to list alone
 * (տվ, տր and կց end the stems of countless participles: հատ-ված, զատ-ված).
 * "|" marks the root.
 */
const STEMS = `
  ամրա|կց արև|մտ արժե|կտրոն բաժնե|տվ երաշխավորա|տվ թույլա|տր խորհրդա|տվ կանխա|տվ
  հաշվե|տվ հուշա|նվեր մատակարարա|տվ նվիրա|տվ պատասխանա|տվ պարգևա|տր պարտքա|տվ
  վարկա|տվ վարձա|տր տեղեկա|տվ փոխա|տվ
  առ|նվազ թույլ|տվ
`;

/** First parts that end in a consonant; recognised only at the start of a word. */
const PREFIXES = "ան առ արտ գեր գյուղ ընդ չընդ ներ չներ վեր փոխ օրենս";

/**
 * First parts whose own last syllable hides a schwa that is not written at the
 * break (ակն-հայտ, ունկն-դրել), recognised before a consonant.
 */
const SCHWA_FINAL_PARTS = /^(?:ան)?(?:ակն|ունկն|ձեռն|հոտն|ոտն)(?=[^աեէըիոօևւյ])/u;

/** A reduplicated root: քաշ-քշել, վազ-վզել, փայլ-փլել. */
const REDUPLICATION = /^(?<onset>[^աեէըիոօևւ])(?:ու|[աեիո])յ?(?<coda>[^աեէըիոօևւյ])(?=\k<onset>\k<coda>)/u;

/** Letter sequences that look like a listed root but belong to another word. */
const LOOKALIKES = `
  ագրեգատ ագրեսի ագրար ադրիլիա ադրատ ադրիատ թանկարժ ինտեգր նեգր էլեկտր անդրան անդրադ
  գերբնակ մեգրել ցանցն տարտր պելպլ
`;

/** Linking vowels. After ե and ո the root դր is not reliable (հիդրո-, կաթեդրա). */
const LINKERS: ReadonlySet<string> = new Set("աեո");
const NOT_AFTER_E_O = /^(?:դր|տնակ|նկար)/u;
/** After ի only the international -գրաֆ / -գրամ (պոլի-գրաֆիա, միլի-գրամ). */
const AFTER_I = /^գրա[ֆմ]/u;

/** Letters before a root that follows a linking vowel: at least a short stem and the vowel. */
const MIN_STEM = 3;

const list = (text: string): string[] => text.trim().split(/\s+/u);

const rootList = list(ROOTS);
const prefixes = list(PREFIXES);
const lookalikes = list(LOOKALIKES);
const stems = list(STEMS).map((entry) => {
  const at = entry.indexOf("|");
  return { text: entry.slice(0, at) + entry.slice(at + 1), at };
});

/** Roots by their first two letters, so most positions cost one lookup. */
const rootsByOnset = new Map<string, string[]>();
for (const root of rootList) {
  const onset = root.slice(0, 2);
  const bucket = rootsByOnset.get(onset);
  if (bucket === undefined) rootsByOnset.set(onset, [root]);
  else bucket.push(root);
}

const opensRoot = (word: string, at: number): boolean =>
  rootsByOnset.get(word.slice(at, at + 2))?.some((root) => word.startsWith(root, at)) ?? false;

function followsFirstPart(word: string, at: number): boolean {
  const before = word[at - 1];
  const rest = word.slice(at);
  if (at >= MIN_STEM && before !== undefined) {
    if (before === "ի") return AFTER_I.test(rest);
    if (LINKERS.has(before)) return before === "ա" || !NOT_AFTER_E_O.test(rest);
  }
  const prefix = word.slice(0, at);
  // Անդրիասյան, անդրոլոգ, անդր-վոլգյան: ան + դր is never the prefix ան-.
  return prefixes.includes(prefix) && !(prefix === "ան" && rest.startsWith("դր"));
}

/** Is the position inside a look-alike (էլե|կտր inside էլեկտր)? */
const insideLookalike = (word: string, at: number): boolean =>
  lookalikes.some((text) => {
    const start = word.lastIndexOf(text, at);
    return start !== -1 && start < at && at < start + text.length;
  });

/**
 * Offsets in `letters` (one word, no intra-word marks) where a listed root with
 * a hidden schwa begins after a first part.
 */
export function rootBoundaries(letters: readonly string[]): number[] {
  // Every Armenian letter is one UTF-16 unit, so string and letter offsets agree.
  const word = letters.join("").toLowerCase();
  const found = new Set<number>();
  for (let at = 2; at < word.length - 1; at++) {
    if (opensRoot(word, at) && followsFirstPart(word, at) && !insideLookalike(word, at)) {
      found.add(at);
    }
  }
  for (const { text, at } of stems) {
    const start = word.indexOf(text);
    if (start !== -1) found.add(start + at);
  }
  for (const firstPart of [SCHWA_FINAL_PARTS, REDUPLICATION]) {
    const match = firstPart.exec(word);
    if (match !== null && !insideLookalike(word, match[0].length)) found.add(match[0].length);
  }
  return [...found].sort((a, b) => a - b);
}
