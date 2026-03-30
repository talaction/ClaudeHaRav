import type { Metadata } from "next";
import { Frank_Ruhl_Libre } from "next/font/google";
import Providers from "./providers";
import "./globals.css";

const frankRuhlLibre = Frank_Ruhl_Libre({
  subsets: ["hebrew", "latin"],
  weight: ["300", "400", "500", "700", "900"],
  variable: "--font-frank",
  display: "swap",
});

export const metadata: Metadata = {
  title: "קלוד הרב — חכמת ישראל במרחק שאלה",
  description:
    "שאל שאלות בהלכה, מחשבת ישראל ופרשנות המקרא וקבל תשובות מבוססות מקורות מ-Sefaria",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl">
      <body className={`${frankRuhlLibre.variable} font-frank`}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
