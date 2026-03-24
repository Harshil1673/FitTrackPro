import { useEffect, useState } from "react";
import { motion, useSpring, useMotionValue } from "framer-motion";

export function CustomCursor() {
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);

  // Snappy tracking for the custom pointer
  const springConfig = { damping: 25, stiffness: 400, mass: 0.2 };
  const smoothX = useSpring(cursorX, springConfig);
  const smoothY = useSpring(cursorY, springConfig);

  const [isHovering, setIsHovering] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches) {
      setIsMobile(true);
      return;
    }

    const moveCursor = (e: MouseEvent) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      if (!isVisible) setIsVisible(true);
    };

    const updateHoverState = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const clickableSelectors = 'a, button, input, select, textarea, [role="button"], [tabindex]:not([tabindex="-1"])';
      const isClickable = target?.closest && target.closest(clickableSelectors);
      setIsHovering(!!isClickable);
    };

    window.addEventListener("mousemove", moveCursor);
    window.addEventListener("mouseover", updateHoverState);
    window.addEventListener("mouseleave", () => setIsVisible(false));
    window.addEventListener("mouseenter", () => setIsVisible(true));

    return () => {
      window.removeEventListener("mousemove", moveCursor);
      window.removeEventListener("mouseover", updateHoverState);
      window.removeEventListener("mouseleave", () => setIsVisible(false));
      window.removeEventListener("mouseenter", () => setIsVisible(true));
    };
  }, [cursorX, cursorY, isVisible]);

  if (isMobile) return null;

  return (
    <>
      <style>
        {`
          @media (pointer: fine) {
            * {
              cursor: none !important;
            }
          }
        `}
      </style>

      {/* Custom Pointer Icon */}
      <motion.div
        className="fixed top-0 left-0 pointer-events-none z-[9999]"
        style={{
          x: smoothX,
          y: smoothY,
          opacity: isVisible ? 1 : 0,
          // Offset slightly so the click target is exactly at the top-left tip of the SVG
          originX: 0,
          originY: 0,
        }}
        animate={{
          scale: isHovering ? 1.1 : 1,
          rotate: isHovering ? -5 : 0,
        }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-[0_0_8px_rgba(var(--primary),0.8)]"
        >
          {/* Outer glow/border of the pointer */}
          <path
            d="M3.75 2.25L20.25 9.75L13.5 12.75L9.75 19.5L3.75 2.25Z"
            fill="url(#pointer-gradient)"
            stroke="white"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="pointer-gradient" x1="3.75" y1="2.25" x2="19.5" y2="19.5" gradientUnits="userSpaceOnUse">
              <stop stopColor="hsl(192, 100%, 50%)" />
              <stop offset="1" stopColor="hsl(280, 100%, 60%)" />
            </linearGradient>
          </defs>
        </svg>

        {/* Hover Click Indicator (Small exploding ping on clickable items) */}
        {isHovering && (
          <motion.div
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: [1, 2, 1.5], opacity: [0, 0.8, 0] }}
            transition={{ duration: 1, repeat: Infinity }}
            className="absolute top-1 left-1 w-2 h-2 rounded-full bg-white blur-[1px]"
          />
        )}
      </motion.div>
    </>
  );
}
