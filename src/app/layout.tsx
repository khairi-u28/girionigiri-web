import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

const zen = localFont({
  variable: "--font-zen",
  src: [
    { path: "./fonts/zen-kaku-500.woff2", weight: "500" },
    { path: "./fonts/zen-kaku-700.woff2", weight: "700" },
    { path: "./fonts/zen-kaku-900.woff2", weight: "900" },
  ],
});
const dela = localFont({ variable: "--font-dela", src: "./fonts/dela-gothic-one.woff2", weight: "400" });
// Holds only the characters of our sound effects, see fonts/README.md.
const reggae = localFont({ variable: "--font-reggae", src: "./fonts/reggae-one-sfx.woff2", weight: "400", preload: false });

export const metadata: Metadata = {
  title: "Giri-giri Onigiri | Pesan sarapan buat besok",
  description: "Onigiri isi lauk lokal, diantar pagi ke mejamu. Pesan dari sekarang, sat set, kenyang!",
};

export const viewport: Viewport = { themeColor: "#D4200F" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${zen.variable} ${dela.variable} ${reggae.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
