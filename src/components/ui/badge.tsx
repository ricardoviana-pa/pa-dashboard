import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "../../lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset",
  {
    variants: {
      variant: {
        default:    "bg-primary-50 text-primary-600 ring-primary/20",
        secondary:  "bg-surface text-muted-foreground ring-border",
        success:    "bg-success/10 text-success ring-success/20",
        warning:    "bg-accent-light text-accent ring-accent/20",
        danger:     "bg-danger/10 text-danger ring-danger/20",
        info:       "bg-info/10 text-info ring-info/20",
        outline:    "bg-transparent text-ink ring-border",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
