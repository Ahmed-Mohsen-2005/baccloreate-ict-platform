"use client";

import { MotionConfig, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { AppShell, type ShellItem } from "@/components/app/app-shell";
import { Link, usePathname } from "@/i18n/navigation";
import { resetDemo } from "./progress";

const ROLES = [
  { key: "student", href: "/demo" },
  { key: "teacher", href: "/demo/teacher" },
  { key: "parent", href: "/demo/parent" },
] as const;

/** The prototype uses the same frame as the real app, plus a switch between the three roles. */
export function Shell({ controls, children }: { controls: React.ReactNode; children: React.ReactNode }) {
  const t = useTranslations("v2");
  const ta = useTranslations("app");
  const path = usePathname();
  const role = path.startsWith("/demo/teacher") || path === "/demo/report" ? "teacher" : path.startsWith("/demo/parent") ? "parent" : "student";

  // A lesson takes the whole screen: nothing to tap by accident.
  if (path.endsWith("/lesson")) {
    return (
      <MotionConfig reducedMotion="user" transition={{ type: "spring", stiffness: 320, damping: 32 }}>
        <div className="v2 domain-cipher">
          <div className="v2-ambient" aria-hidden />
          <main id="main">{children}</main>
        </div>
      </MotionConfig>
    );
  }

  const items: Record<typeof role, ShellItem[]> = {
    student: [
      { href: "/demo", label: t("nav.today"), icon: "home" },
      { href: "/demo/map", label: t("nav.map"), icon: "map" },
      { href: "/demo/lesson", label: t("nav.lesson"), icon: "lesson" },
      { href: "/demo/practice", label: t("nav.practice"), icon: "practice" },
      { href: "/demo/quiz", label: t("nav.quiz"), icon: "quiz" },
    ],
    teacher: [
      { href: "/demo/teacher", label: ta("nav.home"), icon: "home" },
      { href: "/demo/teacher/class", label: ta("nav.class"), icon: "attendance" },
      { href: "/demo/teacher/quizzes", label: ta("nav.quizzes"), icon: "quiz" },
      { href: "/demo/teacher/student", label: ta("nav.feedback"), icon: "feedback" },
      { href: "/demo/report", label: ta("nav.report"), icon: "report" },
    ],
    parent: [{ href: "/demo/parent", label: ta("nav.home"), icon: "home" }],
  };

  return (
    <AppShell
      brand={t("preview")}
      items={items[role]}
      controls={
        <>
          {controls}
          {role === "student" && <button type="button" onClick={resetDemo} className="min-h-11 font-semibold underline underline-offset-4">{t("reset")}</button>}
        </>
      }
      banner={
        <nav aria-label={ta("demoRoles.label")} className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-1 px-5 pt-4 md:px-8">
          <span className="text-sm text-pencil">{ta("demoRoles.label")}</span>
          <span className="flex rounded-2xl bg-ink/6 p-1">
            {ROLES.map((r) => (
              <Link key={r.key} href={r.href} aria-current={role === r.key ? "page" : undefined} className="relative isolate inline-flex min-h-11 items-center rounded-xl px-4 text-sm font-semibold no-underline aria-[current=page]:text-paper">
                {role === r.key && <motion.span layoutId="role" className="absolute inset-0 -z-10 rounded-xl bg-accent" />}
                {ta(`demoRoles.${r.key}`)}
              </Link>
            ))}
          </span>
        </nav>
      }
    >
      {children}
    </AppShell>
  );
}
