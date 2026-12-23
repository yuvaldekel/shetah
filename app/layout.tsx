import type { Metadata, Viewport } from "next";
import "@fontsource-variable/heebo";
import "./globals.css";
import { Toasts } from "@/components/Toasts";

export const metadata: Metadata = {
  title: "שבוע שטח · פלוגה ד׳",
  description: "טבלאות ופליירים לשבוע שטח של פלוגה ד׳",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#27331f" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return <html lang="he" dir="rtl"><body>{children}<Toasts /></body></html>;
}
