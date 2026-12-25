import { useTranslations } from "next-intl";
import { ConfirmAction } from "@/components/app/confirm-action";
import { hideLesson, publishLesson } from "./actions";
import type { Stage } from "./load";

export function PublishLesson({ id, version, code, stage }: { id: string; version: string; code: string; stage: Stage }) {
  const t = useTranslations("teacher.lessons");
  return stage === "live"
    ? <ConfirmAction action={hideLesson} fields={{ id }} label={t("hide")} title={t("hideTitle", { code })} body={t("hideBody")} confirm={t("hide")} done={t("hidden")} />
    : <ConfirmAction action={publishLesson} fields={{ id, version }} variant="primary" label={t("publish")} title={t("publishTitle", { code })} body={t("publishBody")} confirm={t("publish")} done={t("published")} />;
}
