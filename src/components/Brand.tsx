import type { SVGProps } from "react";

/** App mark: four cloths, one dealer button. Same drawing as the app icon. */
export function BrandMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" {...props}>
      <clipPath id="brand-clip">
        <rect width="64" height="64" rx="15" />
      </clipPath>
      <g clipPath="url(#brand-clip)">
        <path fill="#3b4150" d="M0 0h32v32H0z" />
        <path fill="#a62542" d="M32 0h32v32H32z" />
        <path fill="#2c5ad2" d="M0 32h32v32H0z" />
        <path fill="#128059" d="M32 32h32v32H32z" />
      </g>
      <circle cx="32" cy="32" r="18.5" fill="#f7f2e7" />
      <path fill="#14141a" fillRule="evenodd" d={DEALER_D} />
    </svg>
  );
}

/** "D" of the dealer button, centred in a 64 × 64 box. */
export const DEALER_D = "M22 22H32.5C38.9 22 43.2 26 43.2 32S38.9 42 32.5 42H22ZM27.6 26.8V37.2H32.3C35.6 37.2 37.5 35.2 37.5 32S35.6 26.8 32.3 26.8Z";
