import { cn } from "@/lib/utils";
import { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: {
    value: number;
    positive: boolean;
  };
  variant?: "default" | "primary" | "accent" | "success";
  className?: string;
}

export function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = "default",
  className,
}: StatCardProps) {
  const variants = {
    default: "glass-card",
    primary: "gradient-primary text-primary-foreground shadow-glow border-none hover:-translate-y-1 hover:shadow-lg transition-all duration-300",
    accent: "gradient-accent text-accent-foreground shadow-glow border-none hover:-translate-y-1 hover:shadow-lg transition-all duration-300",
    success: "bg-success text-success-foreground border-none hover:-translate-y-1 hover:shadow-lg transition-all duration-300",
  };

  const iconVariants = {
    default: "bg-primary/10 text-primary",
    primary: "bg-primary-foreground/20 text-primary-foreground",
    accent: "bg-accent-foreground/20 text-accent-foreground",
    success: "bg-success-foreground/20 text-success-foreground",
  };

  const isColored = variant !== "default";

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "relative overflow-hidden rounded-xl p-5",
        variants[variant],
        className
      )}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className={cn("text-sm font-medium", isColored ? "opacity-90" : "text-muted-foreground")}>
            {title}
          </p>
          <p className="text-2xl font-bold tracking-tight">{value}</p>
          {subtitle && (
            <p className={cn("text-xs", isColored ? "opacity-75" : "text-muted-foreground")}>
              {subtitle}
            </p>
          )}
          {trend && (
            <div className={cn("flex items-center gap-1 text-xs font-medium", 
              trend.positive ? "text-success" : "text-destructive"
            )}>
              <span>{trend.positive ? "↑" : "↓"}</span>
              <span>{Math.abs(trend.value)}%</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={cn("rounded-lg p-2.5", iconVariants[variant])}>
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
    </motion.div>
  );
}
