import type { Metadata } from "next";
import { AccountControls } from "@/components/app/controls";
import { Shell } from "@/components/v2/shell";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function DemoLayout({ children }: { children: React.ReactNode }) {
  return <Shell controls={<AccountControls theme="system" signedIn={false} />}>{children}</Shell>;
}
