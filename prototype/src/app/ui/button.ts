import { computed, Directive, input } from "@angular/core";

export type ButtonVariant = "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
export type ButtonSize = "default" | "sm" | "lg" | "icon" | "icon-sm";

const base =
  "inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

const variants: Record<ButtonVariant, string> = {
  default: "bg-primary text-primary-foreground hover:bg-primary-hover",
  outline: "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted",
  secondary: "bg-secondary text-secondary-foreground hover:bg-slate-200",
  ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted",
  destructive: "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
  link: "text-primary underline-offset-4 hover:underline",
};

const sizes: Record<ButtonSize, string> = {
  default: "h-8 gap-1.5 px-2.5",
  sm: "h-7 gap-1 rounded-[min(var(--radius-md),12px)] px-2.5 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
  lg: "h-9 gap-1.5 px-3",
  icon: "size-9",
  "icon-sm": "size-7 rounded-[min(var(--radius-md),12px)]",
};

export const buttonClasses = (variant: ButtonVariant = "default", size: ButtonSize = "default") => `${base} ${variants[variant]} ${sizes[size]}`;

/** Button styles for <button> and <a>. Mirrors the shadcn/ui button. */
@Directive({
  selector: "button[hrBtn], a[hrBtn]",
  host: { "[class]": "classes()", "data-slot": "button" },
})
export class Btn {
  readonly variant = input<ButtonVariant>("default");
  readonly size = input<ButtonSize>("default");
  protected readonly classes = computed(() => buttonClasses(this.variant(), this.size()));
}
