import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

interface Tilt3DCardProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
}

export function Tilt3DCard({
  children,
  className = '',
  maxTilt = 9,
  glare = true,
}: Tilt3DCardProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [enabled, setEnabled] = useState(false);
  const [transform, setTransform] = useState(
    'perspective(950px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)'
  );
  const [glarePos, setGlarePos] = useState<{ x: number; y: number; opacity: number }>({
    x: 50,
    y: 50,
    opacity: 0,
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEnabled(!coarse && !reduced);
  }, []);

  const handleMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!enabled || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotateY = (px - 0.5) * maxTilt * 2;
      const rotateX = (0.5 - py) * maxTilt * 2;
      setTransform(
        `perspective(950px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) scale3d(1.015,1.015,1.015)`
      );
      if (glare) {
        setGlarePos({ x: px * 100, y: py * 100, opacity: 0.22 });
      }
    },
    [enabled, glare, maxTilt]
  );

  const handleLeave = useCallback(() => {
    if (!enabled) return;
    setTransform('perspective(950px) rotateX(0deg) rotateY(0deg) scale3d(1,1,1)');
    setGlarePos((prev) => ({ ...prev, opacity: 0 }));
  }, [enabled]);

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={
        enabled
          ? {
              transform,
              transformStyle: 'preserve-3d',
              transition:
                glarePos.opacity > 0
                  ? 'transform 90ms ease-out'
                  : 'transform 420ms cubic-bezier(0.16, 1, 0.3, 1)',
            }
          : undefined
      }
      className={`relative will-change-transform ${className}`}
    >
      {children}
      {enabled && glare && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit] transition-opacity duration-300 z-20"
          style={{
            opacity: glarePos.opacity,
            background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255,255,255,0.42) 0%, var(--accent-soft) 32%, transparent 72%)`,
          }}
        />
      )}
    </div>
  );
}
