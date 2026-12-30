import { notFound } from "next/navigation";
import { TrainingSession } from "@/features/training/TrainingSession";
import { MODE_SLUG, SLUG_TO_MODE } from "@/features/training/modeMeta";
import { MESSAGES } from "@/i18n/messages";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(SLUG_TO_MODE).map((slug) => ({ mode: slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  const key = SLUG_TO_MODE[mode];
  if (!key) return {};
  return { title: `${MESSAGES.ja.modeName[key]} / ${MESSAGES.en.modeName[key]}`, alternates: { canonical: `train/${MODE_SLUG[key]}/` } };
}

export default async function TrainPage({ params }: { params: Promise<{ mode: string }> }) {
  const { mode } = await params;
  const key = SLUG_TO_MODE[mode];
  if (!key) notFound();
  return <TrainingSession modeKey={key} />;
}
