"use client";
import { useState } from "react";
import { Button } from "@/components/ui";

const STEP = 50;

// Shows the first 50 items and a button for the next 50: drawing hundreds of questions with math at once makes typing slow.
// children: (item) => element
export default function LongList({ items, children }) {
  const [count, setCount] = useState(STEP);
  return (
    <>
      {items.slice(0, count).map(children)}
      {items.length > count && (
        <Button variant="outline" className="w-full" onClick={() => setCount(count + STEP)}>
          Show more ({items.length - count} left)
        </Button>
      )}
    </>
  );
}
