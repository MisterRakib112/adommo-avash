import type { Metadata } from "next";
import { Sora, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import Providers from "@/components/shared/Providers";

// Latin headings and UI text. Variable font, so no weight list is needed.
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
});

// Bangla text (questions, names). Not preloaded: most pages are English, and the
// browser only fetches it when Bangla characters appear.
const bangla = Hind_Siliguri({
  variable: "--font-hind",
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  preload: false,
});

export const metadata: Metadata = {
  title: "Adommo Avash | Your coaching center, on your phone",
  description: "Your class routine on your phone, for SSC and HSC students, with online exams and a leaderboard for SSC. Faster CQ marks are coming soon.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  // The script sets the visitor's colour theme (components/shared/ColorPicker.jsx) before the first paint;
  // suppressHydrationWarning because React did not put that attribute there.
  // data-scroll-behavior: a new page opens at the top at once, only same-page links scroll smoothly
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${sora.variable} ${bangla.variable} h-full antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{var c=localStorage.getItem("color-theme");if(c)document.documentElement.dataset.color=c}catch(e){}` }} />
      </head>
      <body className="min-h-full flex flex-col"><Providers>{children}</Providers></body>
    </html>
  );
}
