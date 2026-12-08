import { useEffect, useRef, useState } from 'react';

const INTERACTIVE_SELECTOR =
  'a, button, [role="button"], input, textarea, select, label, [data-cursor="pointer"]';

interface CustomCursorProps {
  hidden?: boolean;
}

export function CustomCursor({ hidden = false }: CustomCursorProps) {
  const [enabled, setEnabled] = useState(false);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const dotInnerRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const ringInnerRef = useRef<HTMLDivElement | null>(null);
  const lastPointerRef = useRef<{ x: number; y: number; hovering: boolean } | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;

    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const syncEnabled = () => {
      setEnabled(pointerQuery.matches && !motionQuery.matches);
    };

    syncEnabled();
    pointerQuery.addEventListener('change', syncEnabled);
    motionQuery.addEventListener('change', syncEnabled);

    return () => {
      pointerQuery.removeEventListener('change', syncEnabled);
      motionQuery.removeEventListener('change', syncEnabled);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (!enabled) {
      root.classList.remove('custom-cursor-active');
      return;
    }

    if (hidden) {
      root.classList.remove('custom-cursor-active');
      if (dotRef.current) dotRef.current.style.opacity = '0';
      if (ringRef.current) ringRef.current.style.opacity = '0';

      const trackWhileHidden = (e: PointerEvent) => {
        if (e.pointerType === 'touch') return;
        lastPointerRef.current = {
          x: e.clientX,
          y: e.clientY,
          hovering:
            e.target instanceof Element && Boolean(e.target.closest(INTERACTIVE_SELECTOR)),
        };
      };

      const clearWhileHidden = () => {
        lastPointerRef.current = null;
      };

      window.addEventListener('pointermove', trackWhileHidden, { passive: true });
      window.addEventListener('blur', clearWhileHidden);
      document.addEventListener('mouseleave', clearWhileHidden);

      return () => {
        window.removeEventListener('pointermove', trackWhileHidden);
        window.removeEventListener('blur', clearWhileHidden);
        document.removeEventListener('mouseleave', clearWhileHidden);
      };
    }

    root.classList.add('custom-cursor-active');

    const initial = lastPointerRef.current;
    let targetX = initial ? initial.x : -100;
    let targetY = initial ? initial.y : -100;
    let ringX = targetX;
    let ringY = targetY;
    let initialized = Boolean(initial);
    let visible = Boolean(initial);
    let isHovering = initial ? initial.hovering : false;
    let isPressed = false;
    let rafId = 0;
    let lastTime = performance.now();

    const applyVisualState = () => {
      const opacity = visible ? '1' : '0';
      if (dotRef.current) {
        dotRef.current.style.opacity = opacity;
      }
      if (ringRef.current) {
        ringRef.current.style.opacity = opacity;
      }

      if (dotInnerRef.current) {
        const dotScale = isPressed ? 0.8 : isHovering ? 0.75 : 1;
        dotInnerRef.current.style.transform = `scale(${dotScale})`;
        dotInnerRef.current.style.backgroundColor = isHovering ? '#51C4E5' : '#3F9AC7';
      }

      if (ringInnerRef.current) {
        const ringScale = isPressed ? 0.84 : isHovering ? 1.55 : 1;
        ringInnerRef.current.style.transform = `scale(${ringScale})`;
        ringInnerRef.current.style.borderColor = isHovering
          ? 'rgba(81, 196, 229, 0.95)'
          : 'rgba(81, 196, 229, 0.7)';
        ringInnerRef.current.style.backgroundColor = isHovering
          ? 'rgba(81, 196, 229, 0.09)'
          : 'rgba(81, 196, 229, 0.03)';
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(now - lastTime, 64);
      lastTime = now;

      const alpha = 1 - Math.pow(1 - 0.16, Math.max(dt, 1) / 16.67);
      ringX += (targetX - ringX) * alpha;
      ringY += (targetY - ringY) * alpha;

      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${targetX}px, ${targetY}px, 0) translate(-50%, -50%)`;
      }
      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!initialized) {
        ringX = targetX;
        ringY = targetY;
        initialized = true;
      }

      const nextHovering =
        e.target instanceof Element && Boolean(e.target.closest(INTERACTIVE_SELECTOR));

      lastPointerRef.current = { x: targetX, y: targetY, hovering: nextHovering };

      if (!visible || nextHovering !== isHovering) {
        visible = true;
        isHovering = nextHovering;
        applyVisualState();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      isPressed = true;
      applyVisualState();
    };

    const handlePointerUp = () => {
      if (!isPressed) return;
      isPressed = false;
      applyVisualState();
    };

    const handleLeave = () => {
      lastPointerRef.current = null;
      if (!visible && !isPressed) return;
      visible = false;
      isHovering = false;
      isPressed = false;
      applyVisualState();
    };

    applyVisualState();
    rafId = window.requestAnimationFrame(tick);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    window.addEventListener('blur', handleLeave);
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.cancelAnimationFrame(rafId);
      root.classList.remove('custom-cursor-active');
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('blur', handleLeave);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, hidden]);

  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-[9999] ${hidden ? 'hidden' : ''}`}
    >
      <div
        ref={ringRef}
        className="pointer-events-none fixed top-0 left-0 opacity-0 transition-opacity duration-200 will-change-transform"
      >
        <div
          ref={ringInnerRef}
          className="h-8 w-8 rounded-full border border-[#51C4E5]/70 bg-[#51C4E5]/[0.03] shadow-[0_0_14px_rgba(81,196,229,0.14)] transition-[transform,border-color,background-color] duration-200 ease-out"
        />
      </div>
      <div
        ref={dotRef}
        className="pointer-events-none fixed top-0 left-0 opacity-0 transition-opacity duration-150 will-change-transform"
      >
        <div
          ref={dotInnerRef}
          className="h-2.5 w-2.5 rounded-full bg-[#3F9AC7] shadow-[0_0_10px_rgba(63,154,199,0.85)] transition-[transform,background-color] duration-150 ease-out"
        />
      </div>
    </div>
  );
}
