import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface MacroBarProps {
  label: string;
  value: number;
  max: number;
  unit?: string;
  variant: "protein" | "carbs" | "fat";
  className?: string;
}

export function MacroBar({ label, value, max, unit = "g", variant, className }: MacroBarProps) {
  const percentage = Math.min((value / max) * 100, 100);

  const colors = {
    protein: { bg: "bg-protein/20", fill: "bg-protein", text: "text-protein" },
    carbs: { bg: "bg-carbs/20", fill: "bg-carbs", text: "text-carbs" },
    fat: { bg: "bg-fat/20", fill: "bg-fat", text: "text-fat" },
  };

  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-center justify-between text-sm">
        <span className={cn("font-medium", colors[variant].text)}>{label}</span>
        <span className="text-muted-foreground">
          {value}/{max}{unit}
        </span>
      </div>
      <div className={cn("h-2.5 w-full rounded-full overflow-hidden", colors[variant].bg)}>
        <motion.div
          className={cn("h-full rounded-full", colors[variant].fill)}
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </div>
  );
}
