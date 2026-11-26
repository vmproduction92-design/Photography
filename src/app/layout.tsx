import type { Metadata } from "next";
import "./globals.css";
import "./services.css";
import "./service-detail.css";

export const metadata: Metadata = {
  title: "Meraj Visuals | Wedding & Lifestyle Photography",
  description: "Meraj Visuals documents weddings, pre-weddings and milestone celebrations with a cinematic eye.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="en"><body>{children}</body></html>;
}
