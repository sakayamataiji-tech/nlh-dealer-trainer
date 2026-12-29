import { generateScenario as generate, type GenerateOptions } from "@/engine/scenarioGenerator";
import { TRAINING_MODES, type Level, type Scenario, type TrainingMode } from "@/engine/scenarioTypes";
import { skillModes, type SkillTag } from "@/engine/skills";
import { pick, weightedPick, type Rng } from "@/engine/shuffle";
import { weaknesses } from "@/stats/aggregate";
import type { CashSettings, StatsData } from "@/stats/types";
import { toRakeRule } from "@/engine/rake";
import type { SessionModeKey } from "./modeMeta";

/** The house settings with the MAX turned from BB into chips for their blinds. */
function cashRule(c: CashSettings) {
  return { sb: c.sb, bb: c.bb, unit: c.unit, rake: toRakeRule(c.rake, c.bb, c.unit) };
}

/** Chooses the next scenario for a session. Answers always come from the engine. */
export function pickScenario(modeKey: SessionModeKey, stats: StatsData, rng: Rng = Math.random): Scenario {
  const levelOf = (m: TrainingMode): Level => stats.settings.levels[m];
  // Apply the user's settings (player count, ante, board-card step) to every generated scenario.
  const playersOf = (m: TrainingMode): number | undefined => {
    const p = m === "hand" || m === "rake" ? "auto" : stats.settings.players[m];
    return p === "auto" ? undefined : p;
  };
  const generateScenario = (m: TrainingMode, level: Level, opts: GenerateOptions): Scenario => {
    return generate(m, level, {
      ...opts,
      players: playersOf(m),
      ante: stats.settings.ante,
      cash: m === "rake" || stats.settings.cash.enabled ? cashRule(stats.settings.cash) : null,
      selectBoardCards: stats.settings.selectBoardCards,
    });
  };
  if (modeKey === "quick") {
    const m = pick(rng, TRAINING_MODES);
    return generateScenario(m, levelOf(m), { rng });
  }
  if (modeKey === "weakness") {
    const weak = weaknesses(stats.records).slice(0, 4);
    if (weak.length === 0) {
      const m = pick(rng, TRAINING_MODES);
      return generateScenario(m, levelOf(m), { rng });
    }
    const item = weightedPick(rng, weak.map((w) => ({ value: w, weight: 1.1 - w.accuracy })));
    if (item.kind === "mode") {
      const m = item.key as TrainingMode;
      return generateScenario(m, levelOf(m), { rng });
    }
    const skill = item.key as SkillTag;
    const m = pick(rng, skillModes(skill).filter((x) => (TRAINING_MODES as readonly TrainingMode[]).includes(x)));
    // The board-card step is a question part, not a scenario property: just make sure it is asked.
    if (skill === "board-card-selection") return generate(m, levelOf(m), { rng, selectBoardCards: true, players: m === "hand" ? undefined : playersOf(m) });
    return generateScenario(m, levelOf(m), { rng, focus: skill });
  }
  return generateScenario(modeKey, levelOf(modeKey), { rng });
}
