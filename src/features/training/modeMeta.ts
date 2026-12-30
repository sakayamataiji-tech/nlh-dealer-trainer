import type { SuitName } from "@/components/Suit";
import type { ActiveMode } from "@/engine/scenarioTypes";

export type SessionModeKey = ActiveMode | "quick" | "weakness";

export const MODE_META: Record<SessionModeKey, { title: string; slug: string }> = {
  hand: { title: "Hand reading", slug: "hand" },
  winner: { title: "Winner", slug: "winner" },
  sidepot: { title: "Side pot", slug: "side-pot" },
  rake: { title: "Rake", slug: "rake" },
  quick: { title: "Quick training", slug: "quick" },
  weakness: { title: "Weak spots", slug: "weakness" },
};

/** Four-colour deck: every training has its own suit, and the suit decides the table cloth. */
export const MODE_SUIT: Record<ActiveMode | "pot", SuitName> = { hand: "spade", winner: "heart", sidepot: "diamond", rake: "club", pot: "club" };
export const suitOfMode = (key: SessionModeKey): SuitName | null => (key === "quick" || key === "weakness" ? null : MODE_SUIT[key]);

/** Old URLs that still open a mode (the POT mode was replaced by RAKE). */
export const LEGACY_SLUGS: Record<string, SessionModeKey> = { pot: "rake" };

export const SLUG_TO_MODE: Record<string, SessionModeKey> = {
  ...LEGACY_SLUGS,
  ...Object.fromEntries((Object.entries(MODE_META) as [SessionModeKey, { slug: string }][]).map(([k, v]) => [v.slug, k])),
};
