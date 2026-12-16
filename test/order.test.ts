import { describe, expect, it } from "vitest";
import { hyphenate, syllabify } from "../src/index.js";

// Examples printed in the RA Minister of Education order N 22-Ն of 14 January
// 2003 "On hyphenation" (https://www.arlis.am/hy/acts/19220). Each is one
// allowed division; "-" marks it. docs/SPEC.md lists the examples that the
// engine does not produce.

const allows = (example: string): void => {
  const at = [...example].indexOf("-");
  const word = example.replace("-", "");
  const ends = new Set<number>();
  let length = 0;
  for (const fragment of syllabify(word)) {
    length += [...fragment].length;
    ends.add(length);
  }
  expect(ends.has(at), `${example}: got ${hyphenate(word)}`).toBe(true);
};

describe("order N 22-Ն: compounds are divided at the root, without its hidden ը", () => {
  const EXAMPLES = `
    դարա-գլուխ ան-վնաս հաշվե-տվություն շարա-դրել նախա-դրյալ հակա-կղերական
    գրա-քննիչ փոխ-գնդապետ ցինկո-գրաֆիա դիա-գրամ ակն-կալել ակն-դետ ունկն-դրել
    հոտն-կայս վազ-վզել վառ-վռուն փայլ-փլել քաշ-քշել գեր-խնդիր
  `;
  it.each(EXAMPLES.trim().split(/\s+/u))("%s", allows);
});

describe("order N 22-Ն: compounds that are divided by syllables only", () => {
  it.each(["գայթակ-ղել", "գերբ-նական", "համալ-սարան", "մասնակ-ցություն"])("%s", allows);
});

describe("order N 22-Ն: Cյ moves whole", () => {
  it.each(["ան-կյուն", "գիտու-թյուն", "Հակո-բյան", "երկարա-կյաց", "լեռնա-գյուղ"])("%s", allows);
});
