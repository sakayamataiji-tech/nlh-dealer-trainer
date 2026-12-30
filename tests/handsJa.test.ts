import { describe, expect, it } from "vitest";
import { winReason } from "@/engine/explain";
import { resolveShowdown } from "@/engine/handComparator";
import { evaluateFive } from "@/engine/handEvaluator";
import { describeHandJa, winReasonJa } from "@/i18n/hands";
import { c } from "./helpers";

describe("Japanese hand descriptions", () => {
  it.each([
    ["As Kd 9c 7h 3s", "役なし（A・K・9・7・3）"],
    ["Js Jd Ac Kh Ts", "Jのワンペア、キッカー A・K・10"],
    ["Ks Kd 8c 8h As", "Kと8のツーペア、キッカー A"],
    ["Ts Td Tc Kh Js", "10のスリーカード、キッカー K・J"],
    ["Ts 9d 8c 7h 6s", "6〜10のストレート"],
    ["5s 4d 3c 2h As", "A〜5のストレート"],
    ["As Kd Qc Jh Ts", "10〜Aのストレート"],
    ["Ah Qh 9h 6h 2h", "♥のフラッシュ（A・Q・9・6・2）"],
    ["Ks Kd Kc 8h 8s", "Kが3枚と8が2枚のフルハウス"],
    ["9s 9d 9c 9h As", "9のフォーカード、キッカー A"],
    ["9h 8h 7h 6h 5h", "5〜9のストレートフラッシュ"],
    ["Ah Kh Qh Jh Th", "ロイヤルフラッシュ（10〜A）"],
  ])("%s → %s", (cards, text) => {
    expect(describeHandJa(evaluateFive(c(cards)))).toBe(text);
  });

  it("says why a hand wins", () => {
    const say = (board: string, a: string, b: string) => {
      const holes = { SB: c(a), BB: c(b) } as const;
      return winReasonJa(
        winReason(resolveShowdown(c(board), [{ id: "SB", hole: holes.SB }, { id: "BB", hole: holes.BB }]), (id) => holes[id as "SB" | "BB"]),
        "BB",
      );
    };
    expect(say("Kh 8d 2c 5s 9h", "Ks 8s", "Ac Ad")).toBe("ツーペアはワンペアより強い。");
    expect(say("Tc Jh Jd 6s 8c", "Kh As", "Ad 4s")).toBe("BBも同じワンペア。2枚目のキッカーが K > 10 で勝ち。");
    expect(say("Ah 9d 4c 2s 7h", "As 9s", "Ad 7d")).toBe("BBも同じツーペア。小さいほうのペアが 9 > 7 で勝ち。");
    expect(say("Ah Kd Qc Js Td", "2c 3d", "4c 5d")).toContain("引き分け");
  });
});
