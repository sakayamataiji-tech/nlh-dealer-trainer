import type { ReactNode } from "react";

/**
 * Table and dealer's console. Phones: the console is a tray under the table, running to the edges.
 * From iPad landscape up they stand side by side.
 */
export function ModeLayout({ table, panel }: { table: ReactNode; panel: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col lg:grid lg:grid-cols-[minmax(0,1fr)_25rem] lg:gap-7 lg:px-6 lg:pb-6 xl:grid-cols-[minmax(0,1fr)_27rem]">
      <div className="flex min-w-0 shrink-0 items-center justify-center sm:px-5 sm:pb-5 lg:px-0 lg:pb-0">{table}</div>
      <div className="well relative z-10 flex min-w-0 flex-1 flex-col gap-3 rounded-t-[26px] px-4 pb-3.5 pt-3.5 short:gap-2 short:pb-2.5 short:pt-2.5 shadow-[0_-14px_30px_rgb(0_0_0/0.4)] sm:gap-4 sm:px-6 sm:pb-6 sm:pt-5 lg:my-auto lg:flex-none lg:rounded-[26px] lg:p-5 lg:shadow-none">{panel}</div>
    </div>
  );
}

export function Question({ children, sub }: { children: ReactNode; sub?: ReactNode }) {
  return (
    <div>
      <h2 className="text-[19px] font-extrabold leading-snug short:text-[17px] lg:text-2xl">{children}</h2>
      {sub && <p className="mt-0.5 text-[13px] leading-snug text-soft short:hidden">{sub}</p>}
    </div>
  );
}

/** Numbers asked one after another: what is done, what is asked now, what is still to come. */
export function Steps({ steps, current }: { steps: { key: string; label: string; value?: string }[]; current: number }) {
  if (steps.length < 2) return null;
  return (
    <ol className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((s, i) => (
        <li key={s.key} aria-current={i === current ? "step" : undefined} className={i > current ? "text-ivory/60" : "text-ivory"}>
          <span className={`block h-1 rounded-full ${i < current ? "bg-ivory/70" : i === current ? "bg-ivory" : "bg-ivory/20"}`} />
          <span className="mt-1 block truncate text-xs font-bold leading-none">{s.label}</span>
          <span className="tabular mt-0.5 block h-4 truncate text-[15px] font-extrabold leading-none">{i < current ? s.value : <span className="opacity-40">–</span>}</span>
        </li>
      ))}
    </ol>
  );
}
