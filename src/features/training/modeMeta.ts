import type { SuitName } from "@/components/Suit";
import type { ActiveMode } from "@/engine/scenarioTypes";

export type SessionModeKey = ActiveMode | "quick" | "weakness";

/** Path of every training under /train/ (its name in words comes from src/i18n). */
export const MODE_SLUG: Record<SessionModeKey, string> = { hand: "hand", winner: "winner", sidepot: "side-pot", rake: "rake", quick: "quick", weakness: "weakness" };

/** Four-colour deck: every training has its own suit, and the suit decides the table cloth. */
export const MODE_SUIT: Record<ActiveMode | "pot", SuitName> = { hand: "spade", winner: "heart", sidepot: "diamond", rake: "club", pot: "club" };
export const suitOfMode = (key: SessionModeKey): SuitName | null => (key === "quick" || key === "weakness" ? null : MODE_SUIT[key]);

/** Old URLs that still open a mode (the POT mode was replaced by RAKE). */
export const LEGACY_SLUGS: Record<string, SessionModeKey> = { pot: "rake" };

export const SLUG_TO_MODE: Record<string, SessionModeKey> = {
  ...LEGACY_SLUGS,
  ...Object.fromEntries((Object.entries(MODE_SLUG) as [SessionModeKey, string][]).map(([k, slug]) => [slug, k])),
};
