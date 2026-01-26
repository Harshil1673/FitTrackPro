import { cn } from "@/lib/utils";
import { Plus, X } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";

interface FABAction {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  variant?: "primary" | "accent" | "success";
}

interface FloatingActionButtonProps {
  actions: FABAction[];
  className?: string;
}

export function FloatingActionButton({
  actions,
  className,
}: FloatingActionButtonProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  const showActions = isOpen || isHovering;

  return (
    <div
      className={cn(
        "fixed bottom-20 right-4 md:bottom-6 md:right-6 z-50",
        className
      )}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      {/* Backdrop blur when open */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-background/60 backdrop-blur-sm"
            onClick={() => setIsOpen(false)}
          />
        )}
      </AnimatePresence>

      <div className="relative">
        {/* Sliding Actions */}
        <AnimatePresence>
          {showActions && (
            <div className="absolute bottom-16 right-0 flex flex-col-reverse gap-3">
              {actions.map((action, index) => (
                <motion.button
                  key={action.label}
                  initial={{ opacity: 0, x: 30, scale: 0.9 }}
                  animate={{ opacity: 1, x: 0, scale: 1 }}
                  exit={{ opacity: 0, x: 30, scale: 0.9 }}
                  transition={{
                    delay: index * 0.06,
                    type: "spring",
                    stiffness: 300,
                    damping: 20,
                  }}
                  onClick={() => {
                    action.onClick();
                    setIsOpen(false);
                  }}
                  className="flex items-center gap-3 group"
                >
                  {/* Label */}
                  <motion.span
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className="
                      rounded-xl 
                      bg-card 
                      px-3 
                      py-2 
                      text-sm 
                      font-medium 
                      shadow-fitness-lg
                      backdrop-blur
                      border
                      transition-all
                      group-hover:shadow-xl
                    "
                  >
                    {action.label}
                  </motion.span>

                  {/* Action Button */}
                  <motion.div
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    className="
                      flex 
                      h-12 
                      w-12 
                      items-center 
                      justify-center 
                      rounded-full 
                      gradient-primary 
                      text-primary-foreground 
                      shadow-fitness-lg
                      ring-2 
                      ring-primary/20
                      group-hover:ring-primary/40
                    "
                  >
                    {action.icon}
                  </motion.div>
                </motion.button>
              ))}
            </div>
          )}
        </AnimatePresence>

        {/* Main FAB */}
        <motion.button
          whileHover={{ scale: 1.12 }}
          whileTap={{ scale: 0.95 }}
          animate={{
            boxShadow: showActions
              ? "0 0 0 0 rgba(0,0,0,0)"
              : "0 0 25px rgba(99,102,241,0.45)",
          }}
          transition={{ type: "spring", stiffness: 300 }}
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            `
            flex 
            h-14 
            w-14 
            items-center 
            justify-center 
            rounded-full 
            transition-all
            duration-300
            `,
            showActions
              ? "bg-muted text-muted-foreground"
              : "gradient-primary text-primary-foreground"
          )}
        >
          {/* Plus / X Rotation */}
          <motion.div
            animate={{ rotate: showActions ? 45 : 0 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
          >
            {showActions ? (
              <X className="h-6 w-6" />
            ) : (
              <Plus className="h-6 w-6" />
            )}
          </motion.div>

          {/* Pulse Ring (idle state) */}
          {!showActions && (
            <motion.span
              className="absolute inset-0 rounded-full border border-primary/40"
              animate={{ scale: [1, 1.4], opacity: [0.6, 0] }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeOut",
              }}
            />
          )}
        </motion.button>
      </div>
    </div>
  );
}
