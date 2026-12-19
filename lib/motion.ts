// Motion tokens for Motion (motion/react). The same values live as CSS variables
// in app/globals.css (--ease-*, --dur-*): change both together.

export const ease = {
  out: [0.23, 1, 0.32, 1], // enter, press, reveal: the default
  inOut: [0.77, 0, 0.175, 1], // movement on screen
  drawer: [0.32, 0.72, 0, 1], // sheets, sidebar, modal
} as const;

// Seconds
export const dur = {
  press: 0.14,
  fast: 0.18,
  base: 0.24, // dashboard ceiling
  slow: 0.4, // landing only
  reveal: 0.6, // landing only
} as const;

export const stagger = { landing: 0.05, dashboard: 0.03 } as const;

// px an element rises while it fades in
export const rise = { landing: 16, dashboard: 8 } as const;

// Exits run at ~70% of the enter duration
export const exit = (d: number) => d * 0.7;
