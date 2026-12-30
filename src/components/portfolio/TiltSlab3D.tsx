"use client";

import { useRef } from "react";

interface TiltSlab3DProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
}

/**
 * GPU-accelerated 3D perspective card/slab with subtle specular glare reflection
 * inspired by PS5 dark UI tiles. Zero React re-renders on pointermove.
 */
export function TiltSlab3D({
  children,
  className = "",
  maxTilt = 6,
}: TiltSlab3DProps) {
  const slabRef = useRef<HTMLDivElement>(null);
  const glareRef = useRef<HTMLDivElement>(null);

  function handleMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = slabRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    const rotY = (px - 0.5) * maxTilt * 2;
    const rotX = (0.5 - py) * maxTilt * 2;

    el.style.transform = `perspective(1000px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translateZ(6px)`;

    if (glareRef.current) {
      glareRef.current.style.opacity = "1";
      glareRef.current.style.background = `radial-gradient(circle at ${(px * 100).toFixed(1)}% ${(py * 100).toFixed(1)}%, rgba(255,255,255,0.14), rgba(225, 29, 72,0.06) 35%, transparent 65%)`;
    }
  }

  function handleLeave() {
    if (slabRef.current) {
      slabRef.current.style.transform =
        "perspective(1000px) rotateX(0deg) rotateY(0deg) translateZ(0px)";
    }
    if (glareRef.current) {
      glareRef.current.style.opacity = "0";
    }
  }

  return (
    <div
      ref={slabRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`relative transition-transform duration-300 ease-out will-change-transform ${className}`}
    >
      {children}
      <div
        ref={glareRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-30 opacity-0 transition-opacity duration-300"
      />
    </div>
  );
}
