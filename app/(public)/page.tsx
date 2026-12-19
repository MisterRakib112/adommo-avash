import Hero from "@/components/landing/hero/Hero";
import Routine from "@/components/landing/Routine";
import { Problems, Roles } from "@/components/landing/Problems";
import Modules from "@/components/landing/Modules";
import Cost from "@/components/landing/Cost";
import PageTransition from "@/components/landing/PageTransition";

export default function Home() {
  return (
    <PageTransition>
      <Hero />
      <Routine />
      <Problems />
      <Modules />
      <Roles />
      <Cost />
    </PageTransition>
  );
}
