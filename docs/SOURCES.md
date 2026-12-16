# Sources & corpora

Provenance ledger for everything `vankatum` has analysed, taken as reference, or
evaluated against. The actual files live under `playground/reference/` which is
**gitignored** — so this document (plus `scripts/fetch-references.sh`) is how we
avoid losing track of them. Re-download everything with:

```sh
./scripts/fetch-references.sh
```

Last verified: 2026-12-16.

---

## A. Existing implementations analysed (prior art)

All Armenian hyphenators in the wild wrap **one** pattern set — Sahak Petrosyan's
Liang patterns (`hyph-hy`), 1428 patterns, encoding only `V·CV` + `և`. We pulled
each to confirm this empirically. See `playground/harness/runner.js` for the
head-to-head (hypher & hyphenopoly both score 7/14, byte-identical output).

| Source | What it is | License | URL | Local path | Finding |
|---|---|---|---|---|---|
| **hyph-utf8 `hyph-hy`** | Canonical TeX Liang patterns (Petrosyan, 2010). Used by TeX/LaTeX, and the upstream of everything else. | LGPL | `https://raw.githubusercontent.com/hyphenation/tex-hyphen/master/hyph-utf8/tex/generic/hyph-utf8/patterns/{tex/hyph-hy.tex,txt/hyph-hy.pat.txt}` | `hyph-utf8/` | 1428 patterns; 1421× `V1CV` + 7× `և`. Zero cluster handling. |
| **Hyphenator.js** `hy.js` | Petrosyan's original artifact (the patterns were written for this first, then adapted to TeX). | LGPL | `https://raw.githubusercontent.com/mnater/Hyphenator/master/patterns/hy.js` | `hyphenator-js/` | Same patterns, hypher format. |
| **hypher** + **hyphenation.hy** | Pure-JS trie engine + the hy pattern package (used by retext etc.). | BSD / MIT | npm `hypher@0.2.5`, `hyphenation.hy@0.2.1` | `npm-hypher/`, `npm-hyphenation.hy/` | Same patterns. One of two engines in our benchmark. |
| **hyphenopoly** | WASM engine (browser polyfill + Node), ships `hy.wasm`. | MIT | npm `hyphenopoly@6.1.0` | `npm-hyphenopoly/` (see `patterns/hy.wasm`) | Same patterns, compiled. Second engine in our benchmark. |
| **Haskell `ekmett/hyphenation`** | Embeds hyph-utf8 data. | BSD-2 | `https://raw.githubusercontent.com/ekmett/hyphenation/master/data/hyph-hy.{pat,hyp}.txt.gz` | `haskell-hyphenation/` | **Byte-identical** to hyph-utf8 `hyph-hy.pat.txt` (verified). |
| **pyphen** | Python hyphenator bundling many Hunspell dicts. | GPL/LGPL/MPL | PyPI `pyphen==0.17.2` | `pyphen/` | **No Armenian dictionary** — confirmed gap in the Python ecosystem. |

Not downloaded, but verified (via research) to reuse the same `hyph-hy` patterns:
**Chromium** (`hyphens:auto`, Chrome/Edge 87+), **Android AOSP**
(`external/hyphenation-patterns`), **LibreOffice** (libhyphen). **Firefox** and
**Safari/WebKit** ship **no** Armenian dictionary at all.

---

## B. Evaluation corpora (gold / reference data)

### In use

| Source | What | License | URL | Local path |
|---|---|---|---|---|
| **English Wiktionary via kaikki.org** | wiktextract JSONL; field `hyphenations[].parts`, `lang_code: hy`. Human-curated `Hyphenation:` lines (full syllabification, Eastern). **Our primary gold.** | CC BY-SA 4.0 + GFDL | `https://kaikki.org/dictionary/Armenian/kaikki.org-dictionary-Armenian.jsonl` (206 MB) | extracted → `wiktionary/wiktionary-hy.tsv` (~2235 rows / 2204 valid words) |
| **ARLIS — Armenian Legal Information System** | Official RA legislation (~208k acts), modern Eastern Armenian formal prose. **Raw text wordlist source** (no hyphenation — used for vocabulary coverage in pattern generation + as a real-text regression corpus, NOT an oracle). | RA government works (public legal acts) | `https://www.arlis.am/DocumentView.aspx?DocID=<id>` — server-rendered HTML, scrapeable via plain `curl` (strip tags → `[Ա-Ֆա-ֆ]+` tokens). One act ≈ 1k+ unique words. | harvester `tools/corpus/fetch-arlis.mjs`; raw → `playground/corpus/arlis/` |

Additional **wordlist coverage** sources (different registers → better pattern generalisation; words only, no hyphenation):

| Source | Register | License | URL | Harvester |
|---|---|---|---|---|
| **Hunspell hy_AM (martakert/hyspell)** | Curated spell-check lexicon (~65k root words) — the single biggest vocabulary source | GPL/LGPL/MPL | `https://raw.githubusercontent.com/martakert/hyspell/master/hy_AM.dic` (first line = count; `root/AFFIXFLAGS`) | `tools/corpus/fetch-wordlists.mjs` |
| **Wikipedia (hy)** | Encyclopedic, all domains | CC BY-SA | `https://hy.wikipedia.org/w/api.php` (`generator=random&prop=extracts&explaintext`) | `tools/corpus/fetch-wiki.mjs` |
| **Wikisource (hy)** | Literary / classical | CC BY-SA / PD | `https://hy.wikisource.org/w/api.php` (same API) | `tools/corpus/fetch-wiki.mjs` |
| **FrequencyWords (hermitdave)** | Spoken/subtitle (OpenSubtitles) | CC-by-sa-4.0 | `https://raw.githubusercontent.com/hermitdave/FrequencyWords/master/content/2018/hy/hy_full.txt` (`word count`) | `tools/corpus/fetch-wordlists.mjs` |

Benchmark harness: `playground/harness/benchmark.mjs`. Compared with
`leftmin=1/rightmin=1`, case-insensitive, `և↔եվ`-normalised, multi-variant =
match-any; rejects corrupt entries where the de-hyphenated form ≠ the word.
Current result (2026-12-16): vankatum **96.4%** (1,725 / 1,789) on the
letter-preserving scope, excluding the 415 schwa words. Of the 64 mismatches, 19
are `ևV` words where the gold writes the `ե-վ` split the pure mode cannot express
and 6 are loanwords in `-իա` the gold keeps as one syllable; most of the rest are
morphological divisions (suffixes `-յան`, `-յա`, `-յալ`; `Բելուջ-ստան`). Root
breaks (SPEC.md "Compounds and prefixes") changed the verdict on six words: two
gained, four lost (տրա-մադ-րել, տե-ղե-կատ-վու-թյուն), all of them words where the
order allows the break the engine makes. The gold is not consistent here: it has
տրա-մադ-րել but տրա-մա-դրու-թյուն. The schwa harness
`playground/harness/schwa-validate.mjs` scores the orthographic mode at **88.8%**
(371 / 418) exact.

The same gold settled two rule questions empirically (see SPEC.md): every `և`
before a vowel is divided `ե-վ` (24 : 0), and no word-final `Cք` cluster ever
takes a schwa (0 : 84), while `Cյ` before a vowel stays together in the majority
(147 : 35, the splits being the morphological suffixes above).

### Manual hyphenations in ARLIS (2026-12-16)

ARLIS is also evidence of where people break words: typists left hyphens and soft
hyphens inside words when acts were laid out. Source: 213,032 Armenian acts from a
local copy of ARLIS (487 M word tokens). A hyphenation counts when its joined form
occurs in at least 20 acts and at least 20 times as often as the hyphenated form.
Scripts: `playground/harness/arlis/`.

| | hits | 0.2.4 | 0.3.0 |
|---|---|---|---|
| hyphen | 110,473 | 91.6% | **95.8%** |
| soft hyphen | 10,406 | 92.3% | **93.8%** |

These hits also guided the choice of roots in `src/roots.ts`, so the gain is
in-sample: it shows that the list does what it was made for, not how it does on
other text. The largest remaining groups are `Cյ` divided the other legal way
(գործողութ-յան) and compounds whose second part opens on a vowel (օտար-երկրյա).

How people divide one cluster after `ա`, before the root vs inside it: գր 876 : 68,
դր 739 : 233, շնորհ 129 : 2, վճար 111 : 0, գծ 66 : 1, but ստ 13 : 572. Hence a list
of roots and not a general rule. For տվ (435 : 353) and տր (85 : 128), which also
end participle stems, only whole stems are listed. Candidates came from the corpus
and were then read by hand; rules learned automatically from the same data found
only about 30% of held-out root breaks and were dropped.

Across the corpus the two changes touch 4.7% of word tokens: 21.3 M breaks moved
to the root, 1.8 M were dropped because the line end would need a written `ը`.

**WikiPron** (`https://github.com/CUNY-CL/wikipron`, CC BY-SA, evaluation only) is
independent of the root list: aligned with the spelling, its transcriptions show
where a schwa is pronounced. Schwa mode finds exactly the right places in **75.1%**
of 3,377 words (70.3% in 0.2.4). The initial `ը` of `ստ-`, `սկ-` is left out of the
comparison, because WikiPron does not transcribe it.

### Candidates — not yet used (future coverage / differential mining / morphology)

| Source | What | Access | Why it matters |
|---|---|---|---|
| **Eastern Armenian National Corpus (EANC)** | ~110M tokens, morphology + lemmas. | Registration; code on GitHub/Bitbucket. `http://www.eanc.net` · paper `https://aclanthology.org/2022.digitam-1.5.pdf` | Large raw wordlist for differential mining at scale (raw text has **no** hyphenation — coverage only, not an oracle). |
| **Nayiri dictionaries** | 144 Armenian dictionaries incl. orthographic (`ուղղագրական`). | `http://www.nayiri.com/` | Authoritative wordlists; some orthographic dicts may mark division. |
| **Armenian spelling learner's dict (Zangak)** | ~38k entries. | `https://zangak.am/armenian-spelling-learners-dictionary` | Curated headword list. |
| **Universal Dependencies (Armenian)** | 3 treebanks (2 Eastern), morphological segmentation. | `https://universaldependencies.org` | Feeds the future **morphological** break layer (compounds, `-յան`). |

---

## C. Authoritative rule sources (the linguistic spec)

Basis for `docs/SPEC.md` and the algorithm.

| Source | Used for | URL |
|---|---|---|
| **Տողադարձ — Armenian Wikipedia** | Core rule list + examples (single C, ≥2 C → last moves, schwa, compounds, acronyms). | `https://hy.wikipedia.org/wiki/Տողադարձ` |
| **RA Minister of Education order «Տողադարձի մասին»** | Official RA hyphenation rules. | `https://www.arlis.am/hy/acts/19220` (order N 22-Ն, 14 January 2003, full text) · `https://iravaban.net/203649.html` |
| **W3C / r12a — Armenian orthography notes** | Line-breaking, `ու` digraph, U+058A hyphen. | `https://r12a.github.io/scripts/armn/hy.html` |
| **Sakayan — Eastern Armenian for the English-Speaking World** | Grammar reference for syllable rules. | (book) |
| **Vaux 1998 — The Phonology of Armenian** | **Schwa (ը) epenthesis** algorithm (planned phase). | (book) |
| **Dum-Tragut 2009 — Armenian: Modern Eastern Armenian** | Modern Eastern phonology/orthography reference. | (book, John Benjamins) |

---

## F. Artifact emitter targets (release pipeline)

vankatum's engine is the single source of truth; at release we emit pattern
files/plugins for the popular hyphenation-consuming tools. **TeX Liang patterns
are the keystone interchange format** — every other target is generated from them
by existing, battle-tested converters. The engine labels a corpus wordlist →
`patgen` learns patterns → downstream formats derive. All formats verified
2026-06-09.

| Target | Format / file | Consumed by | How it's produced | Reference |
|---|---|---|---|---|
| **TeX / LaTeX** | `hyph-hy.tex` (`\patterns{…}` + `\hyphenation{…}` exceptions) | TeX, LuaTeX, XeTeX, ConTeXt; upstream of all others | `patgen` / `pypatgen` over engine-labelled wordlist | `https://ctan.org/pkg/patgen` · `https://github.com/pgmmpk/pypatgen` |
| **Hunspell / libhyphen** | `hyph_hy_AM.dic` (first line = `UTF-8`, then patterns) | **Adobe InDesign** (Hunspell dict provider), LibreOffice, OpenOffice, Scribus | TeX patterns + exceptions as whole-word patterns + non-standard rules, run through upstream `substrings.pl` (`tools/emit/dic/build.mjs`) | `https://github.com/hunspell/hyphen` · `https://helpx.adobe.com/indesign/kb/add_cs_dictionaries.html` |
| **Chromium / Minikin** | `hyph-hy.hyb` (packed trie binary; alphabet + suffix-compressed trie) | Chrome, Edge, Chromium, Android | `mk_hyb_file.py` (AOSP Minikin, Apache-2.0, vendorable) over TeX patterns | `https://android.googlesource.com/platform/frameworks/minikin/+/master/doc/hyb_file_format.md` · `https://chromium.googlesource.com/chromium/src/+/main/third_party/hyphenation-patterns/build-hyb.sh` |
| **JS web ecosystem** | `hyphenation.hy.json` (`{id, leftmin, rightmin, patterns, exceptions}`) | hypher, Hyphenator.js, retext, 11ty, Prince-style toolchains | transform TeX patterns → hypher trie object | `https://github.com/bramstein/hypher` |
| **Runtime (no file)** | `hyphenateText()` soft-hyphen — already shipped in the TS package | any JS/web app directly | the engine itself | `src/text.ts` |

**Fidelity is measured, not assumed.** Liang patterns are a lossy compression of
the engine. The pipeline diffs emitted-pattern output against the engine over the
corpus and publishes the agreement %; residual mismatches go into the TeX
`\hyphenation{}` exception list for exact reproduction. The TS engine remains the
authoritative reference for anyone who can run it.

**End to end, in the real consumers.** A format can be valid for our own Liang
applier and still be read differently by the program that consumes it, so the
last build step (`tools/emit/e2e/run.sh`, also a CI job) runs every corpus word
through the real thing: the C libhyphen at a pinned commit, called the way
LibreOffice calls it (`hnj_hyphen_hyphenate3`); LuaTeX's own `lang.hyphenate`
over `hyph-hy.tex`; and hypher over the `.json`. Each must reproduce the engine
on 100% of the corpus, non-standard breaks included, or the build fails. This
gate exists because the 0.2.1 artifacts passed every in-house check while real
libhyphen reproduced 70% of words (no `substrings.pl` step, `և` rules overridden)
and hypher ignored the boundary patterns and all exceptions (`.` instead of `_`,
wrong exception syntax).

**Generalisation is held-out, not just on-corpus.** `tools/emit/verify.mjs`
measures exact reproduction on the full training corpus (100%, by construction:
44,947 patterns + 1,888 exceptions over 87,452 words / 208,194 break points).
To measure *unseen* words, `tools/emit/holdout.mjs` splits the corpus by content
hash into train (~90%) and a held-out ~10% (8,687 words / 20,550 break points),
trains patterns on the train split only, then applies them to the held-out words:
**98.47% recall, 99.69% precision, 95.8% of words broken exactly right**
(2026-12-16). Held-out words are absent from the training dictionary, so patgen
exceptions cannot memorise them — this is pure pattern generalisation,
reproducible with `node tools/emit/holdout.mjs`.

**Character-changing breaks — `.dic` only.** Liang patterns are letter-preserving,
so the epenthetic ը written at a break inside a vowelless cluster
(`գրել → գը-րել`, `սկիզբ → ըս-կիզբ`) can only be expressed by libhyphen's
**non-standard hyphenation**. `tools/emit/dic/nonstandard.mjs` builds the rules
and `tools/emit/dic/build.mjs` assembles them into `hyph_hy_AM.dic`. Two
libhyphen properties shape the assembly: at each letter it applies only the
pattern of the one automaton state it reached (hence `substrings.pl`, which folds
every embedded pattern into its container), and `substrings.pl` carries a rule's
replacement into a containing pattern only if the rule came first in its input
(hence non-standard rules first, shortest first). pyphen implements these
semantics differently and is not a valid stand-in. Schwa rules are **whole-word
anchored** (`.word.`) at priority 9 — local/substring rules interfere across words
and can't be made mutually exclusive without patgen (which has no non-standard
mode); whole-word anchoring collides on a word with two schwa breaks, so only
single-schwa-break words are emitted. Result over the 87k corpus (2026-12-16):
**0 spurious ը on 64,439 non-schwa words; 100% of 19,809 single-break schwa words
covered; 3,204 words (13.9% of schwa words — several breaks, or a schwa only in
the last syllable) defer to the runtime engine** (safe under-hyphenation). Schwa
correctness is bounded by the engine's schwa syllabifier (88.8% vs gold).

**No `ե-վ` break in any artifact.** The ligature `և` before a vowel splits as
`Ե-րե-վան`, which changes text *after* the break. LibreOffice Writer cannot
render that: `SvxGetAltSpelling` (`editeng/source/misc/unolingu.cxx`) puts the
whole replacement before the hyphen and keeps the word's own letters after it,
so a rule `և9ա/ե=վա,1,2` comes out as `Երեվ-ան`, whatever its cut (seen in
Writer 26.8 PDF output, 2026-10-31). Every non-standard rule LibreOffice ships
changes only the left side (`asz-szony`, `till-lata`), and
`assertChangeBeforeBreak` refuses any other kind at build time. Words with `ևV`
are therefore not broken there (safe under-hyphenation); `.tex` / `.json` /
`.hyb` never carried the break (the engine labels no break at `ևV`, so patgen
learns to inhibit it).

**Checked in LibreOffice itself.** Besides the libhyphen gate, the `.oxt` was
installed into Writer 26.8.2 and 1,658 corpus words were rendered to PDF in
columns of three widths: 3,626 line breaks, none outside the breaks the `.dic`
allows (2026-10-31). In InDesign 2026 (21.6, Hunspell plugin re-signed by
`install/indesign/macos.sh`) the same words were laid out through ExtendScript
at two column widths: 1,118 line breaks, all where the `.dic` allows, and the
schwa breaks drawn with their `ը` (`դասագըր-քային`). After compounds were divided
at their roots, 1,081 words with a listed root were rendered in Writer at three
widths: 1,940 line breaks, 315 of them with a written `ը`, none outside the
allowed ones (2026-12-16; InDesign not repeated). These checks are manual;
they are not part of CI.

**.hyb is best-effort.** Chromium's Minikin trie packs each node into a 32-bit
word, so it cannot hold a pattern set as diverse as the one our ~87k-word corpus
produces (even ~7.5k patterns overflow it — the limit is distinct-pattern
diversity, not raw count). The release therefore skips `.hyb` and instead always
ships the **Minikin trio** (`hyph-hy.pat.txt` / `.chr.txt` / `.hyp.txt`) so a
Chrome/Android builder can run `mk_hyb_file.py` against whatever corpus subset
fits their build. The trio + `mk_hyb_file.py` are vendored under `tools/emit/`.

---

## D. Project tooling

| Dep | Purpose |
|---|---|
| `typescript` (strict) | Core language. |
| `vitest` | Test runner. |
| `fast-check` | Property-based / invariant fuzzing. |
| `publint`, `@arethetypeswrong/cli` | Packaging gate on the packed tarball (exports / files / type resolution), run in CI and before publish. |

---

## E. Licensing notes (for redistribution)

- **Gold data is CC BY-SA 4.0 + GFDL (Wiktionary).** If any extracted gold ships
  inside the published package/repo, it needs attribution + share-alike. It is
  currently kept out of git (in `playground/`); the package itself ships no
  Wiktionary data.
- The reference pattern files are LGPL/MIT/BSD — used only for *analysis and
  benchmarking*, never vendored into the shipped library. vankatum's algorithm is
  independent (rule-based), not derived from the `hyph-hy` patterns.
- **`mk_hyb_file.py`** (AOSP Minikin) is vendored at `tools/emit/vendor/` under
  **Apache-2.0** (license header preserved) — it converts our generated patterns
  to the Chromium `.hyb` binary; it is a build tool, not shipped in the package.
- **`corpus/wordlist.txt`** (committed) holds only bare lowercase words from the
  six sources above — facts, no hyphenations or act text — so it is safe to
  commit and is the reproducible input for CI pattern builds. Generated artifacts
  (`artifacts/`) are gitignored release outputs. The letter class used by every
  harvester and by the labeller is `[ա-ֈ]` (U+0561–U+0588): the 2026-06 snapshot
  used `[ա-ֆ]`, which stops one codepoint short of the ligature `և` (U+0587) and
  silently dropped or split every `և` word (0 of 84k), so no pattern ever learned
  a `և` context. Fixed and re-harvested 2026-09-05: 1,702 `և` words of 87,452.
  The same harvesters also split words at the intra-word marks `՞ ՛ ՜ ՚`
  (`ինչո՞ւ` → `ինչո` + `ւ`, `իհա՛րկե` → `իհա` + `րկե`), leaving fragments in
  the 2026-09-05 snapshot (e.g. 15 words starting with `ւ`, `-ությո` stems).
  Fixed 2026-10-17 (`tools/corpus/words.mjs` keeps the marks inside the word and
  strips them, matching the engine); the committed snapshot still carries the
  fragments until the next re-harvest.
