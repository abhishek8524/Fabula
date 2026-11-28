import "@fontsource/caveat/500.css";
import "@fontsource/caveat/600.css";
import "@fontsource/caveat/700.css";
import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Fabula — say it messy, see it clearly",
  description: "Explain anything out loud. Fabula turns it into a storyboard, problem map, or step-by-step board — live.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
