import { ViewTransition } from "react";

// Wrap each public page (not the layout: layouts persist, so enter/exit never fire there).
// The animations are the page-in / page-out classes in globals.css. default="none" keeps this
// wrapper quiet during other transitions on the page.
export default function PageTransition({ children }) {
  return (
    <ViewTransition enter="page-in" exit="page-out" default="none">
      {children}
    </ViewTransition>
  );
}
