// Puts text into an <input> or <textarea> at the cursor (or replaces the selected text).
// Returns the new full value; the caller saves it in React state.
// After React re-renders, call `placeCursor` so the cursor ends up in the right place.
export function insertAtCursor(element, sym) {
  const start = element.selectionStart ?? element.value.length;
  const end = element.selectionEnd ?? element.value.length;
  const value = element.value.slice(0, start) + sym.insert + element.value.slice(end);

  // Where the cursor (or highlight) should go afterwards
  const [selStart, selEnd] = sym.select
    ? [start + sym.select[0], start + sym.select[1]]
    : [start + sym.insert.length, start + sym.insert.length];

  const placeCursor = () => {
    element.focus();
    element.setSelectionRange(selStart, selEnd);
  };
  return { value, placeCursor };
}
