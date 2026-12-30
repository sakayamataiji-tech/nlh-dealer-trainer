"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { TableAction, Street } from "@/engine/actions";
import { STREETS } from "@/engine/actions";
import { useI18n } from "@/i18n";
import { cn, formatChips } from "@/lib/utils";

export function actionText(a: TableAction): string {
  const amt = a.amount !== undefined ? ` ${formatChips(a.amount)}` : "";
  switch (a.type) {
    case "ante":
      return `ANTE${amt}`;
    case "post_sb":
      return `POST SB${amt}`;
    case "post_bb":
      return `POST BB${amt}`;
    case "fold":
      return "FOLD";
    case "check":
      return "CHECK";
    case "call":
      return `CALL${amt}`;
    case "bet":
      return `BET${amt}`;
    case "raise":
      return `RAISE${amt}`;
    case "allin":
      return `ALL-IN${amt}`;
  }
}

const TYPE_STYLE: Record<TableAction["type"], string> = {
  ante: "text-soft",
  post_sb: "text-soft",
  post_bb: "text-soft",
  fold: "text-ivory/55",
  check: "text-soft",
  call: "",
  bet: "font-extrabold",
  raise: "font-extrabold",
  allin: "justify-self-start rounded-[5px] bg-ivory px-1.5 font-extrabold text-ink",
};

interface Row {
  who: string;
  text: string;
  type: TableAction["type"];
}

/** Collapse a run of antes posted by every player into one row ("ALL  ANTE 25 × 6"). */
function rowsFor(actions: TableAction[], nameOf: (id: string) => string): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < actions.length; i++) {
    const a = actions[i];
    if (a.type === "ante") {
      let j = i;
      while (j + 1 < actions.length && actions[j + 1].type === "ante" && actions[j + 1].amount === a.amount) j++;
      const count = j - i + 1;
      if (count > 1) {
        rows.push({ who: "ALL", text: `ANTE ${formatChips(a.amount ?? 0)} × ${count}`, type: "ante" });
        i = j;
        continue;
      }
    }
    rows.push({ who: nameOf(a.playerId), text: actionText(a), type: a.type });
  }
  return rows;
}

/** Street-grouped action list. Raise/bet/all-in amounts are "to" (street total). */
export function ActionLog({ actions, nameOf }: { actions: TableAction[]; nameOf: (id: string) => string }) {
  const streets = STREETS.filter((s) => actions.some((a) => a.street === s));
  return (
    <div className="flex flex-col gap-3">
      {streets.map((s: Street) => (
        <div key={s}>
          <div className="mb-1 text-[13px] font-bold text-soft">{s[0].toUpperCase() + s.slice(1)}</div>
          <ol className="tabular grid grid-cols-[4rem_1fr] gap-x-3 gap-y-0.5 text-[15px]">
            {rowsFor(
              actions.filter((a) => a.street === s),
              nameOf,
            ).map((row, i) => (
              <li key={i} className="contents">
                <span className="text-soft">{row.who}</span>
                <span className={cn("font-semibold", TYPE_STYLE[row.type])}>{row.text}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/** The log with amounts gives the answer away, so it only opens after answering. */
export function ActionLogToggle({ actions, nameOf }: { actions: TableAction[]; nameOf: (id: string) => string }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex h-10 items-center gap-1.5 text-[13px] font-bold text-soft hover:text-ivory">
        {open ? t.logHide : t.logShow}
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} strokeWidth={2.6} />
      </button>
      {open && <ActionLog actions={actions} nameOf={nameOf} />}
    </div>
  );
}
