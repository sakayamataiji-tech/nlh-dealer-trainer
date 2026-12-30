import { useCallback, useState } from "react";
import type { NumericQuestion } from "@/engine/scenarioTypes";

/**
 * Amounts asked one after another (side pots, rake). An amount already entered can be opened
 * again and corrected; after that it goes on with the first one still missing.
 */
export function useAmounts(questions: readonly NumericQuestion[], onDone: (amounts: Record<string, number>) => void) {
  const [step, setStep] = useState(0);
  const [amounts, setAmounts] = useState<Record<string, number>>({});
  const [value, setValue] = useState("");
  /** The field shows an earlier answer: the first digit typed replaces it. */
  const [fresh, setFresh] = useState(false);
  const question = questions[step];

  const goTo = useCallback(
    (i: number) => {
      const old = amounts[questions[i].key];
      setStep(i);
      setValue(old === undefined ? "" : String(old));
      setFresh(old !== undefined);
    },
    [amounts, questions],
  );
  const type = useCallback((v: string) => {
    setValue(v);
    setFresh(false);
  }, []);
  const submit = useCallback(() => {
    if (!value || !question) return;
    const next = { ...amounts, [question.key]: Number(value) };
    setAmounts(next);
    const missing = questions.findIndex((q) => next[q.key] === undefined);
    if (missing < 0) return onDone(next);
    setStep(missing);
    setValue("");
    setFresh(false);
  }, [value, question, amounts, questions, onDone]);

  return {
    step,
    question,
    amounts,
    /** Entering this amount completes the answer. */
    isLast: questions.every((q) => q === question || amounts[q.key] !== undefined),
    goTo,
    /** Spread into NumberInput. */
    input: { value, fresh, onChange: type, onSubmit: submit, onBack: step > 0 ? () => goTo(step - 1) : undefined },
  };
}
