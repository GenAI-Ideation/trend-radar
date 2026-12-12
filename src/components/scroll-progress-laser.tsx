"use client";

import { motion, useScroll, useSpring } from "framer-motion";

export function ScrollProgressLaser() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 28,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="fixed inset-x-0 top-16 z-50 h-[2.5px] origin-left bg-gradient-to-r from-cyan-400 via-amber-400 to-rose-500 shadow-[0_0_16px_rgba(34,211,238,0.85)]"
    />
  );
}
