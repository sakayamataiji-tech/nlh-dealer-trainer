import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

type Variant = "primary" | "secondary" | "ghost";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary: "plaque font-extrabold font-stretch-semi-expanded",
  secondary: "key font-bold",
  ghost: "font-bold text-soft hover:bg-white/8 hover:text-ivory",
};
const SIZES: Record<Size, string> = {
  sm: "h-10 rounded-xl px-3.5 text-sm",
  md: "h-12 rounded-xl px-5 text-[15px]",
  lg: "h-14 rounded-2xl px-6 text-lg",
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button({ className, variant = "secondary", size = "md", ...props }, ref) {
  return <button ref={ref} className={cn("inline-flex select-none items-center justify-center gap-2 disabled:pointer-events-none", VARIANTS[variant], SIZES[size], className)} {...props} />;
});
