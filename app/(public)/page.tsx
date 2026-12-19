import Hero from "@/components/landing/hero/Hero";
import Routine from "@/components/landing/Routine";
import { Problems } from "@/components/landing/Problems";
import Modules from "@/components/landing/Modules";
import Teachers from "@/components/landing/Teachers";
import Cost from "@/components/landing/Cost";
import PageTransition from "@/components/landing/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <Hero />
      <Routine />
      <Problems />
      <Modules />
      <Teachers />
      <Cost />
    </PageTransition>
  );
}
