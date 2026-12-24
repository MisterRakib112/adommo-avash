import { Container } from "@/components/ui";

// The hero's background, with room at the top for the fixed navbar
export default function NotesLayout({ children }) {
  return (
    <div className="hero-bg min-h-dvh pb-20 pt-24 sm:pt-28">
      <Container>{children}</Container>
    </div>
  );
}
