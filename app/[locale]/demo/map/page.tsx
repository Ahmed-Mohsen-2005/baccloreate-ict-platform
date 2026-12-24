import { setRequestLocale } from "next-intl/server";
import { WorldMap } from "@/components/v2/world-map";
import { getDemoCurriculum } from "../data";

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { units } = getDemoCurriculum(locale);
  return <WorldMap units={units} />;
}
