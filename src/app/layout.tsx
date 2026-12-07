import type { Metadata } from "next";
import localFont from "next/font/local";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { LogoProvider } from "@/components/loader/LogoProvider";
import "./globals.css";
import "./services.css";
import "./service-detail.css";
import "./typography.css";
import "@/components/admin/loading.css";

const gotham = localFont({
  src: [
    { path: "./fonts/gotham-light.otf", weight: "300", style: "normal" },
    { path: "./fonts/gotham-book.otf", weight: "400", style: "normal" },
    { path: "./fonts/gotham-italic.otf", weight: "400", style: "italic" },
    { path: "./fonts/gotham-medium.otf", weight: "500", style: "normal" },
    { path: "./fonts/gotham-bold.otf", weight: "700", style: "normal" },
  ],
  variable: "--font-gotham",
  display: "swap",
});

const logoSvg = readFileSync(join(process.cwd(), "public", "media", "Logo", "vm-logo-animated.svg"), "utf8");

export const metadata: Metadata = {
  title: "Meraj Visuals | Wedding & Lifestyle Photography",
  description: "Meraj Visuals documents weddings, pre-weddings and milestone celebrations with a cinematic eye.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en" className={gotham.variable}><body><LogoProvider svg={logoSvg}>{children}</LogoProvider></body></html>;
}
