import * as React from "react";
import { cn } from "@/lib/utils";

interface PageContainerProps {
  children: React.ReactNode;
  className?: string;
}

export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div className={cn("min-h-screen scroll-smooth", className)}>
      {children}
    </div>
  );
}

interface PageContentProps {
  children: React.ReactNode;
  className?: string;
}

export function PageContent({ children, className }: PageContentProps) {
  return (
    <div className={cn(
      "p-4 sm:p-6 lg:px-8 xl:px-12 pb-24 space-y-6",
      "max-w-7xl mx-auto w-full",
      className
    )}>
      {children}
    </div>
  );
}

interface PageSectionProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  className?: string;
}

export function PageSection({ title, subtitle, children, className }: PageSectionProps) {
  return (
    <section className={cn("space-y-3", className)}>
      {(title || subtitle) && (
        <div className="space-y-1">
          {title && <h2 className="text-sm font-semibold text-foreground">{title}</h2>}
          {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
        </div>
      )}
      {children}
    </section>
  );
}
