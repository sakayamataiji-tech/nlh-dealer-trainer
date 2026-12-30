import type { SVGProps } from "react";

export type SuitName = "spade" | "heart" | "diamond" | "club";

/** Drawn in a 100 × 100 box. Shapes, not text glyphs: ♥ and friends turn into emoji on some phones. */
export const SUIT_PATH: Record<SuitName, string> = {
  spade:
    "M50 4C46 19 34 29 24 39C15 48 9 55 9 65C9 77 18 85 29 85C37 85 43 81 47 75C46 85 42 92 34 96H66C58 92 54 85 53 75C57 81 63 85 71 85C82 85 91 77 91 65C91 55 85 48 76 39C66 29 54 19 50 4Z",
  heart:
    "M50 95C46 84 35 73 25 62C14 50 7 41 7 29C7 16 17 7 29 7C39 7 46 13 50 23C54 13 61 7 71 7C83 7 93 16 93 29C93 41 86 50 75 62C65 73 54 84 50 95Z",
  diamond: "M50 3C57 20 70 37 86 50C70 63 57 80 50 97C43 80 30 63 14 50C30 37 43 20 50 3Z",
  club: "M50 5C61.6 5 71 14.4 71 26C71 31.7 68.7 36.9 65 40.7C67.4 40 69.9 39.6 72.4 39.6C84.6 39.6 94 49 94 61C94 73 84.6 82.4 72.6 82.4C64 82.4 56.8 77.6 53 70.6C53.4 82.5 57.4 91.4 66.5 96H33.5C42.6 91.4 46.6 82.5 47 70.6C43.2 77.6 36 82.4 27.4 82.4C15.4 82.4 6 73 6 61C6 49 15.4 39.6 27.6 39.6C30.1 39.6 32.6 40 35 40.7C31.3 36.9 29 31.7 29 26C29 14.4 38.4 5 50 5Z",
};

export function Suit({ suit, ...props }: { suit: SuitName } & SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" fill="currentColor" {...props}>
      <path d={SUIT_PATH[suit]} />
    </svg>
  );
}
