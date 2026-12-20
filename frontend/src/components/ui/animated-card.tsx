import * as React from "react";
import { motion, HTMLMotionProps } from "framer-motion";
import { cn } from "@/lib/utils";

interface AnimatedCardProps extends Omit<HTMLMotionProps<"div">, "ref"> {
  variant?: "default" | "interactive" | "floating" | "glass";
}

const AnimatedCard = React.forwardRef<HTMLDivElement, AnimatedCardProps>(
  ({ className, variant = "default", children, ...props }, ref) => {
    const variants = {
      default: "bg-card border border-border/50 rounded-xl shadow-card",
      interactive: "bg-card border border-border/50 rounded-xl shadow-card cursor-pointer",
      floating: "bg-card border border-border/50 rounded-xl shadow-lg",
      glass: "glass-elevated rounded-xl",
    };

    return (
      <motion.div
        ref={ref}
        className={cn(variants[variant], className)}
        {...props}
      >
        {children}
      </motion.div>
    );
  }
);
AnimatedCard.displayName = "AnimatedCard";

export { AnimatedCard };
