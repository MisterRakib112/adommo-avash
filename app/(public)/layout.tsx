import MotionProvider from "@/components/landing/MotionProvider";
import Navbar from "@/components/landing/Navbar";
import Footer from "@/components/landing/Footer";
import WebsiteProvider from "@/components/landing/WebsiteProvider";
import { getFees, getTeachers } from "@/lib/website";

// Shared frame for the public pages: dark theme, navbar, footer. URLs are unchanged:
// the (public) folder name is not part of the route.
export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [teachers, fees] = await Promise.all([getTeachers(), getFees()]);
  return (
    <div data-theme="dark" data-public className="flex min-h-dvh flex-1 flex-col bg-canvas text-ink">
      <a
        href="#main"
        className="fixed left-3 top-3 z-[60] -translate-y-20 rounded-lg bg-surface px-4 py-2 text-sm font-semibold focus:translate-y-0"
      >
        Skip to content
      </a>
      <MotionProvider>
        <WebsiteProvider teachers={teachers} fees={fees}>
          <Navbar />
          <main id="main" className="flex-1">
            {children}
          </main>
        </WebsiteProvider>
      </MotionProvider>
      <Footer />
    </div>
  );
}
