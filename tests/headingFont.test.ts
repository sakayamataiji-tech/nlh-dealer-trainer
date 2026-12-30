import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** Headings are set in a font cut down to the characters of the wording (scripts/subset-heading-font.py). */
describe("Japanese heading font", () => {
  it("has every Japanese character used in the messages", () => {
    const read = (path: string) => readFileSync(new URL(`../src/${path}`, import.meta.url), "utf8");
    const have = new Set(read("fonts/mplus1-heading-ja.chars.txt"));
    const used = new Set((read("i18n/messages.ts") + read("i18n/hands.ts")).match(/[\u3041-\u3096\u30a1-\u30ff\u3400-\u9fff]/g));
    expect([...used].filter((c) => !have.has(c)).join("")).toBe("");
  });
});
