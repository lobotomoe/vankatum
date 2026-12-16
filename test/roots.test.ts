import { describe, expect, it } from "vitest";
import { hyphenate, syllabifyWithSchwa } from "../src/index.js";
import { rootBoundaries } from "../src/roots.js";
import { hidesSchwa } from "../src/sonority.js";

describe("root boundaries", () => {
  it.each([
    ["փաստաթղթերի", "փաս-տա-թղթե-րի"],
    ["օրենսգրքի", "օ-րենս-գրքի"],
    ["անվտանգության", "ան-վտան-գու-թյան"],
    ["թույլտվություն", "թույլ-տվու-թյուն"],
    ["գյուղատնտեսական", "գյու-ղա-տնտե-սա-կան"],
    ["արևմտյան", "ա-րև-մտյան"],
    ["Փաստաթղթերի", "Փաս-տա-թղթե-րի"],
  ])("%s -> %s", (word, expected) => {
    expect(hyphenate(word)).toBe(expected);
  });

  it.each(["ինտեգրում", "էլեկտրոն", "հիդրոէլեկտրակայան", "ագրեսիա", "անդրանիկ", "Անդրիասյան", "ցանցնել"])(
    "finds no root inside %s",
    (word) => {
      expect(rootBoundaries([...word])).toEqual([]);
    },
  );

  it("counts letters, not marks", () => {
    expect(hyphenate("անվնա՞ս")).toBe("ան-վնա՞ս");
  });
});

describe("hidden schwa at the line end", () => {
  it.each([
    ["ժողովրդի", "ժո-ղովրդի"],
    ["խորհրդի", "խորհրդի"],
    ["փետրվարի", "փետրվա-րի"],
  ])("leaves %s unbroken where ը would have to be written", (word, expected) => {
    expect(hyphenate(word)).toBe(expected);
  });

  it.each([
    ["կազմվել", "կազմ-վել"],
    ["կողմնակի", "կողմ-նա-կի"],
    ["օբյեկտներ", "օ-բյեկտ-ներ"],
    ["թարգման", "թարգ-ման"],
  ])("still breaks %s, whose cluster needs none", (word, expected) => {
    expect(hyphenate(word)).toBe(expected);
  });

  it("is never needed for a single consonant", () => {
    expect(hidesSchwa(["ր"], "դ")).toBe(false);
    expect(hidesSchwa([], "դ")).toBe(false);
  });
});

describe("schwa mode keeps the schwa of a compound's root", () => {
  it.each([
    ["անվնաս", "ան-վը-նաս"],
    ["երկարաձգել", "եր-կա-րա-ձը-գել"],
    ["ինքնանկար", "ինք-նա-նը-կար"],
    ["արտադրել", "ար-տադ-րել"],
    ["տեղեկատվական", "տե-ղե-կատ-վա-կան"],
  ])("%s -> %s", (word, expected) => {
    expect(syllabifyWithSchwa(word).join("-")).toBe(expected);
  });
});
