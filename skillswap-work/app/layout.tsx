import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SkillSwap — Turn Skills Into Shared Magic",
  description: "A peer-powered skill exchange community. Learn from people around you, teach what you love, and exchange knowledge with time credits.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
