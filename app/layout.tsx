import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import "@fontsource-variable/heebo";
import "./globals.css";
import { AppProvider } from "@/components/App";
import { Toasts } from "@/components/Toasts";
import { whoami } from "@/lib/server/auth";
import { teamMode } from "@/lib/server/db";

export const metadata: Metadata = {
  title: "שבוע שטח · פלוגה ד׳",
  description: "טבלאות ופליירים לשבוע שטח של פלוגה ד׳",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#27331f" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  await connection();
  const who = await whoami();
  return <html lang="he" dir="rtl"><body><AppProvider value={{ team: teamMode, ...who }}>{children}<Toasts /></AppProvider></body></html>;
}
