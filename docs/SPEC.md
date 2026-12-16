# Armenian hyphenation — rule specification

The linguistic contract `vankatum` implements. Source of truth for the algorithm and tests.
Authoritative references at the bottom.

## Scope

Two variants, selectable from one core:

- **eastern** — Eastern Armenian, reformed (Abeghyan) orthography. RA state standard.
- **western** — Western Armenian, classical (Mashtotsian) orthography.

`leftmin = 1`, `rightmin = 2`. Armenian hyphenation is syllable-based and imposes
no minimum-letter rule, so a single vowel may legitimately stand at a line end
(`ա-թոռ`, `ա-շա-կերտ`) — unlike English, which forbids it (see References).
Raising `leftmin` to 2 is a print house-style choice applied at render time, not
an orthographic requirement. Both minima count letters, per word, and must be
non-negative integers (anything else is rejected, not silently coerced).

## Nuclei (syllable count = nucleus count)

A syllable carries exactly one nucleus. Nuclei:

- Vowels: `ա ե է ը ի ո օ`
- Digraph `ու` (= `ո`+`ւ`, U+0578 U+0582) — one vowel /u/, **never split**.
- Ligature `և` (U+0587, = `ե`+`ւ`, /jɛv/) — carries a vowel; treated as a nucleus with an inherent `v` coda.

Everything else in the Armenian block is a consonant. In reformed orthography `ւ` (yiwn) occurs **only** inside `ու`; a standalone `ւ` is a classical-mode signal.

## Core rule — consonants between two nuclei

For a gap of `k` consonants between two adjacent nuclei, the break is placed so the **next syllable's onset is exactly one consonant** (or zero). Equivalently:

| k | rule | break position | example |
|---|------|----------------|---------|
| 0 | hiatus | between the two vowels | բուր-ժու-**ա**-կան, լե-գե-ոն |
| 1 | the consonant moves to next line | before that consonant | ա-**շ**ակերտ, նկա-**ր**ել |
| ≥2 | **only the last** consonant moves; the rest stay | before the last consonant | կար-դալ, հաղ-թել, կանգ-նել, հարց-նել, Աստ-ղիկ, թարգ-ման, ա-ռանցք-ներ |

Geminates fall out of the k≥2 rule automatically: բեր-րի.

A word with one nucleus is a monosyllable and never breaks: մարդ, գիրք.

Two refinements, both below: a compound is divided at its root (դարա-գլուխ, see
"Compounds and prefixes"), and a break that would need a written `ը` at the line
end is not made (ժո-ղովրդի, see "Hidden schwa at the line end").

**`C` + `յ` is a choice.** The order allows both անկ-յուն and ան-կյուն, both
գիտութ-յուն and գիտու-թյուն, both Հակոբ-յան and Հակո-բյան; only in compounds is
the morpheme break the sole one (երկարա-կյաց, լեռնա-գյուղ). The engine always
keeps `Cյ` together, which is right in every case.

### Ligature և before a vowel

`և` + vowel is pronounced /ev/ + vowel with the `վ` as the onset of the next
syllable (հե-տե-վել, Ե-րե-վան, ա-րե-վելք) — the k=1 rule applied to the
ligature's hidden `վ`. The syllable boundary therefore lies **inside** the
ligature, and the only correct break spells it out as `ե-վ`. That changes
letters, so the letter-preserving core emits **no break** there at all
(`հե-տևել`, `Ե-րևան`): the alternative `հե-տև-ել` would strand the `վ` at the
line end, the same error as `աշակ-երտ`. The Wiktionary gold confirms it — every
`ևV` word is hyphenated as `ե-վ`, never as `և-V`. The `ե-վ` break is delivered
where letters may change: the `.dic` artifact (libhyphen non-standard rules).
`և` before a consonant, or word-final, stays whole and breaks normally
(`թև-ճակ`, `բա-րև-ներ`, `տե-րև`).

## Intra-word marks

Armenian writes its intonation marks inside the word, on the stressed vowel:
`ինչո՞ւ`, `ո՛չ`, `ա՜խ`, and in classical spelling the elision apostrophe
`կ՚ուզեմ`. UAX #29 word segmentation keeps such a token as one word, so the
engine sees through the marks: `ՙ ՚ ՛ ՜ ՞ ՟` (U+0559, U+055A–U+055C, U+055E,
U+055F) are transparent to syllabification and stay attached to the letter they
follow (`ին-չո՞ւ`, `բուր-ժու-ա՞-կան`; the `ու` in `ո՞ւ` is still one nucleus).
The բութ `՝` (U+055D) and the full stop `։` are inter-word punctuation and split
words as usual.

## Unwritten schwa (ը) epenthesis

The schwa /ə/ is pronounced but not written between many consonant clusters; it
appears in the **hyphenated** form (RA orthographic rule) but not when the word
is unbroken. Its position is fully predictable.

**Sources:** Dolatian 2023, *Isomorphism between orthography and underlying forms
in the syllabification of the Armenian schwa* (Phonological Data and Analysis
5(4), open access; + 2021 slides) — schwa placement = **right-to-left directional
syllabification** (Itô 1989 CVCC template). RA orthographic convention
(hy.wikipedia Տողադարձ) for how/where the `ը` is written at a break.

### Syllable template & sonority

Maximal syllable = **(C)(j)V(C)(C)**: onset ≤ 1 consonant (+ optional glide `յ`,
already a nucleus-merge), nucleus, coda ≤ 2 consonants **with falling sonority**.

Sonority, high → low: vowel > glide (`յ ւ`) > liquid (`ր ռ լ`) > nasal (`մ ն`) >
fricative (`վ զ ս ժ շ ղ խ հ ֆ`) > stop/affricate (`բ պ փ գ կ ք դ տ թ ձ ծ ց ջ ճ չ`).
A two-consonant coda `C1C2` (C1 nearer the nucleus) is legal iff
`sonority(C1) > sonority(C2)`.

**Appendix ք.** A word-final `ք` (the old plural / case suffix) is extrasyllabic:
it closes any coda regardless of sonority and does not count towards the
two-consonant limit — ոտք, գնացք, կռիչք, աշխատանք, ա-ռանցք-ներ — instead of
taking a schwa of its own (`*գը-նա-ցըք`). Empirical basis: in the Wiktionary gold
not one of the 17 non-falling `Cք` finals (ցք, ծք, չք, թք, ջք, …) writes a schwa,
against 84 that do not. A `ք` that is not the outermost consonant is an ordinary
stop (ոտ-քըս).

### Algorithm (right-to-left)

Written vowels (incl. `ու`, `և`, yod nuclei) are nuclei. Parse right-to-left;
maximise onsets; any consonant that cannot attach as an onset (max 1) or inside a
legal falling-sonority coda (max 2) gets an epenthetic `ə` as its own nucleus.
(OT equivalent: `*CC ≫ Onset ≫ Dep`, with `Align-σ-Left`.) All examples below are
attested in Dolatian and reproducible by the procedure:

| context | rule | example |
|---|---|---|
| 2C `C1C2V` | `C1ə·C2V` | տնել→`tə.nel`, քրել→`pə.rel` |
| 3C `C1C2C3V` | `C1əC2·C3V` | կրբան→`kər.ban`, խնտալ→`xən.tal` |
| 4C, C2C3 = legal coda | `C1əC2C3·C4V` (1 schwa) | պնդրել→`pənd.rel` |
| 4C, C2C3 ≠ legal coda | `C1ə·C2əC3·C4V` (2 schwas) | մգրդել→`mə.gər.del` |
| medial 2C `VC1C2V` | `VC1·C2V` (no schwa) | բարգիլ→`bar.gil` |
| medial 3C, C1C2 = coda | `VC1C2·C3V` (no schwa) | անցրեվ→`ants.rev` |
| medial 3C, can't syllabify | `V·C1əC2·C3V` | պեդրվար→`pe.dər.var` |

### Word-initial sibilant + stop — exception

`#[ս զ շ ժ] + stop` puts `ə` **before** the sibilant (the sibilant syllabifies as
a coda, not an onset): սկիզբ→`ըս-կիզբ`, ստանալ→`ըս-տանալ`, զբոսանք→`ըզ-բոսանք`,
շտապել→`ըշ-տապել` (RA rule: «Զբ, զգ, շտ, սպ, սկ, ստ … ը-ն գրվում է բառի առաջին
բաղաձայնից առաջ»). This overrides the general `C1ə` placement word-initially. It
applies only to an **epenthetic** schwa followed by a syllable that begins with a
stop/affricate — a written `ը` (`շը…`) and a following vowel or sonorant
(սը-րահ) are untouched.

**Proper names keep the cluster.** The same RA order exempts proper names that
begin with these clusters: no `ը` is written and the cluster stays whole
(Ստե-փան, never Ըս-տեփան). Capitalisation is the only signal of a proper name the
engine has, so a capitalised word (Ստեփան, ՍՏԱՆԱԼ) keeps its initial sibilant +
stop as one onset. A sentence-initial common noun (Ստանալ) therefore loses its
`Ըս-` break — a missed break, which is invisible, rather than a wrong one.
An all-caps word that does take a schwa gets a capital `Ը` (ԳԸ-ՐԵԼ).

### Output: character-changing breaks — a separate mode (ADR)

A schwa break **writes `ը`** at line end + next-line start (հետաքըր-քըրվել) but the
word carries no `ը` when unbroken (հետաքրքրվել). So it changes characters — it is a
TeX-style **discretionary break** `\discretionary{pre}{post}{nobreak}`, not a plain
break point. The `ե-վ` split of `և` (above) is the second break of this kind.

**Decision:** character-changing breaks are an **additional output mode**, kept out
of the pure core.
- `syllabify` / `hyphenate` / `hyphenateText` stay strictly letter-preserving (the
  conservation invariant is sacred there). They emit only break *positions*; for
  clusters that would require epenthesis, and for `և` before a vowel, they simply
  produce no break (safe under-break).
- `syllabifyWithSchwa` is the orthographic mode: it returns syllables with the
  schwa **materialised** as `ը` (գը-րել), for syllabification, teaching and as the
  engine behind the character-changing rules.
- Downstream, the character-changing breaks ship only where the format can express
  them: libhyphen **non-standard hyphenation** in `hyph_hy_AM.dic` (schwa rules
  from `syllabifyWithSchwa`, plus the seven `և`+vowel → `ե-վ` rules). TeX/hypher
  patterns and soft hyphens cannot change letters and carry neither. A general
  discretionary-break API (`{ index, pre, post, nobreak }`) is future work.

The two modes share the same right-to-left syllabifier; only the rendering differs.

**Validation:** the ~418 schwa words in the Wiktionary gold set
(`playground/reference/wiktionary/`, harness `playground/harness/schwa-validate.mjs`)
and the WikiPron pronunciations are the empirical oracles; results and the
remaining errors are in SOURCES.md §B. The Wiktionary gold is itself inconsistent
on the word-initial sibilant rule (ըզ-գուշացում vs սը-պաս), so the RA rule stands
as written.

### Hidden schwa at the line end

The order writes the hidden `ը` in the syllables next to the break: ժողո-վըր-դի.
The letter-preserving modes cannot, so they make no break there (ժո-ղովրդի,
never *ժո-ղովր-դի). `hidesSchwa` in `src/sonority.ts` decides from the consonants
left behind after the vowel: a schwa is needed where they rise into a sonorant
(ժողովր-դի), or rise again after the first pair (հանգս-տի). It is not needed for

- stops and fricatives side by side: օբյեկտ-ներ, էքս-պերտ, ուղեկց-վել;
- a fricative + `մ` before a sonorant or a fricative: կողմ-նակի, կազմ-վել.

This is more permissive than the coda template above, because a missed schwa and
a lost break are weighed differently: the order itself prints կազմ-վել and
կարմ-րել as correct next to կազմը-վել and կարմը-րել.

## Compounds and prefixes

Rule 3 of the order: a compound or prefixed word may be divided at the root, and
the root's hidden `ը` is then **not** written: դարա-գլուխ, ան-վնաս,
հաշվե-տվություն, շարա-դրել, գրա-քննիչ, փոխ-գնդապետ. The letter rule alone would
cut the first syllable of the root (*դարագ-լուխ, *անվ-նաս). Nothing in the letters
tells դարա-գլուխ from վագ-րեր, so `src/roots.ts` lists the roots that open on two
consonants. A listed root is recognised

- after a linking vowel `ա`, `ե`, `ո` with at least two letters before it
  (փաստա-թղթերի); after `ի` only `-գրաֆ-` / `-գրամ` (միլի-գրամ);
- after a listed prefix or first part at the start of the word (ան-, առ-, ընդ-,
  ներ-, վեր-, փոխ-, օրենս-, ...);
- in a listed stem, for roots too short to list alone (պատասխանա-տվություն,
  վարձա-տրել);
- after a first part with its own hidden schwa (ակն-կալել, ունկն-դրել), and in
  reduplications (քաշ-քշել, վազ-վզել).

In every case the root must contain a written vowel of its own, and a list of
look-alikes (էլեկտրոն, ինտեգրում, ագրեսիա) is excluded.

Where the order allows both the root and the syllable break (ան-օգուտ //
անօ-գուտ, արագ-ընթաց), the engine gives the syllable break. For the
roots գր and դր both are in use; the engine gives the root break, the more
frequent one in hand-hyphenated ARLIS text (SOURCES.md §B), though Wiktionary
often has the other (տրա-մադ-րել).

`syllabifyWithSchwa` treats the root as a word of its own, so it keeps its schwa
(դա-րա-գը-լուխ, ան-վը-նաս), except that գր / դր / տր / տվ before a vowel lose it
after a linking vowel (ար-տադ-րել, տե-ղե-կատ-վա-կան).

**Examples of the order that the engine does not produce** (a miss leaves the
syllable break): բացա-տրական, երկնա-սլաց, համա-կրանք, հեծ-կլտոց, չարա-ճճի,
մելո-դրամա, բջջա-պլազմա; in schwa mode the loanwords էլեկ-տըրական, ֆոքս-տըրոտ and
the reduplications and reduced first parts դըռն-բաց, գըռ-գռալ, ճըռ-ճռոց. Of
optional doublets (կարմ-րել // կարմը-րել) it writes one.

## Never break

- Letter abbreviations / acronyms: ԽՍՀՄ, ԱՊՀ, ԵԱՍԿ (RA rule: «Տառային և
  վանկատառային հապավումները չեն տողադարձվում»). Implemented as: an all-uppercase
  word of two or more letters is never broken (a capitalised word such as Երևան
  hyphenates normally). All-caps running text is therefore not hyphenated either —
  a wrong break is a visible error, a missed one is not.
- Inside `ու` or `և` (see §Ligature և before a vowel for the `ևV` consequence).

## Western / classical orthography variant

Selectable with `{ variant: "western" }` (default `"eastern"`). It is the **same
core** — same break rule, same schwa sonority — over a different nucleus config
(`src/orthography.ts`). The investigation behind it found the tokenizer delta is
much smaller than it first appears:

- **Standalone `ւ` and `յ` are already consonants**, so the classical sequences
  `իւ` (ի + ւ-coda), `եւ` (ե + ւ-coda) and `ոյ` (ո + յ-coda) syllabify correctly
  with **no** special casing — they fall out of the shared core. E.g. classical
  `արիւն → ա-րիւն` (matching reformed `ա-րյուն`), `քոյր → քոյր` (monosyllable),
  `միութիւն → մի-ու-թիւն`. The `ու` digraph and `և` ligature are unchanged.
- **The one genuine delta** is the vowel+vowel glide-digraphs `եա` (/ja/, reformed
  `յա`) and `եօ` (/jo/, reformed `յո`). Western reads each as **one nucleus that
  never splits**; the Eastern engine reads the same two letters as hiatus. So
  `ատեան → ա-տեան` and `Սարգսեան → Սարգ-սեան` in Western, vs `ա-տե-ան` /
  `Սարգ-սե-ան` in Eastern. The `եա`/`եօ` digraph outranks the `յ`-glide
  (`յեա` = `յ`-onset + `եա`-nucleus, one syllable).

Single vowels are the same inventory in both (`ա ե է ը ի ո օ`); the Eastern/Western
consonant voicing shift does not change manner of articulation, so the schwa
sonority classes are shared unchanged.

**Caveat (provisional).** `եա`/`եօ` are merged whenever the two letters are
adjacent. Across a morpheme boundary they can be genuine hiatus (`/e.a/`), which
this purely-orthographic pass cannot detect. The Western gold set (`test/western.gold.ts`) is
hand-derived from the rules and **pending native-speaker review**. Reformed
↔ classical *transliteration* is out of scope: the engine hyphenates classical
text as written, it does not convert orthographies.

**Out of scope for now:** Western pattern *artifacts* (`hyph-hyw.tex` / `.dic` /
`.json`). They need a classical-orthography training corpus, which does not exist
yet; the whole `tools/emit/*` pipeline remains Eastern-only.

Sources for the classical↔reformed correspondences: en.wikipedia.org/wiki/Armenian_orthography_reform.

## References

- Տողադարձ — Armenian Wikipedia: https://hy.wikipedia.org/wiki/Տողադարձ
- «Տողադարձի մասին», RA Minister of Education and Science order N 22-Ն of 14 January 2003, the full rule text: https://www.arlis.am/hy/acts/19220
- W3C Armenian orthography notes: https://r12a.github.io/scripts/armn/hy.html
- UAX #29 Unicode Text Segmentation (word boundaries; Armenian marks are word-internal): https://www.unicode.org/reports/tr29/
