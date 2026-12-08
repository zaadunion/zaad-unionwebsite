import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface EntranceSplashProps {
  ready: boolean;
  onComplete: () => void;
}

export function EntranceSplash({ ready, onComplete }: EntranceSplashProps) {
  const prefersReduced = useReducedMotion();
  const [minDurationElapsed, setMinDurationElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const holdMs = prefersReduced ? 500 : 2000;
    const timer = window.setTimeout(() => {
      setMinDurationElapsed(true);
    }, holdMs);
    return () => window.clearTimeout(timer);
  }, [prefersReduced]);

  useEffect(() => {
    if (!minDurationElapsed || !ready || exiting) return;
    setExiting(true);
  }, [minDurationElapsed, ready, exiting]);

  useEffect(() => {
    if (!exiting) return;
    const finishMs = prefersReduced ? 220 : 500;
    const timer = window.setTimeout(() => {
      onComplete();
    }, finishMs);
    return () => window.clearTimeout(timer);
  }, [exiting, onComplete, prefersReduced]);

  return (
    <motion.section
      aria-label="ZAAD Students Union Entrance"
      initial={{ opacity: 1 }}
      animate={exiting ? { opacity: 0 } : { opacity: 1 }}
      transition={{
        duration: prefersReduced ? 0.2 : 0.48,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-[#171C2B] px-6 select-none"
    >
      <div className="flex flex-col items-center justify-center">
        {!imgFailed ? (
          <motion.img
            src="/assets/aistudio/Zaad-removebg-preview_94349395.png"
            alt="ZAAD — Zeal For Academic Advancement Of Da'wa"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, scale: 0.82 }}
            animate={
              exiting
                ? { opacity: 0, scale: prefersReduced ? 1 : 1.06 }
                : prefersReduced
                ? { opacity: 1 }
                : { opacity: 1, scale: [0.82, 1.03, 1] }
            }
            transition={{
              duration: exiting
                ? prefersReduced
                  ? 0.2
                  : 0.48
                : prefersReduced
                ? 0.25
                : 1.15,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="h-72 w-72 sm:h-96 sm:w-96 md:h-[28rem] md:w-[28rem] max-w-[82vw] max-h-[65vh] object-contain drop-shadow-[0_0_22px_rgba(255,255,255,0.2)]"
          />
        ) : (
          <motion.span
            initial={{ opacity: 0 }}
            animate={{ opacity: exiting ? 0 : 1 }}
            className="font-display text-5xl font-extrabold tracking-tight text-white"
          >
            ZAAD
          </motion.span>
        )}

        {!prefersReduced && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: exiting ? 0 : 1 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className="mt-4 h-[2px] w-32 overflow-hidden rounded-full bg-white/10"
          >
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.9, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full bg-gradient-to-r from-[#327DBB] via-[#51C4E5] to-white"
            />
          </motion.div>
        )}
      </div>
    </motion.section>
  );
}
