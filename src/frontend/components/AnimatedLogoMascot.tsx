'use client';

import React, { useEffect, useState } from 'react';

export type MascotState = 'idle' | 'creating' | 'happy';

interface AnimatedLogoMascotProps {
  className?: string;
  state?: MascotState;
  /** Optional external look direction, e.g. when typing in an input */
  lookAt?: 'center' | 'left' | 'right' | 'down';
  /** Show a crisp white rounded-lg badge behind the black mascot (recommended on dark headers) */
  badge?: boolean;
}

const EYE_GLANCES: Array<{ x: number; y: number }> = [
  { x: 2.2, y: -1.0 },
  { x: -2.0, y: -0.8 },
  { x: 0.2, y: 1.8 },
  { x: 2.5, y: -1.4 },
  { x: 0, y: 0 },
];

export function AnimatedLogoMascot({
  className = 'h-8 w-8',
  state = 'idle',
  lookAt,
  badge = true,
}: AnimatedLogoMascotProps) {
  const [blinking, setBlinking] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [winkSide, setWinkSide] = useState<'none' | 'left' | 'right'>('none');
  const [glanceIdx, setGlanceIdx] = useState(0);
  const [hairWiggle, setHairWiggle] = useState(false);

  // Periodic natural blink
  useEffect(() => {
    const blinkInterval = window.setInterval(() => {
      setBlinking(true);
      window.setTimeout(() => setBlinking(false), 160);
    }, 3400);
    return () => window.clearInterval(blinkInterval);
  }, []);

  // Periodic eye movement & subtle hair twitch
  useEffect(() => {
    const glanceInterval = window.setInterval(
      () => {
        setGlanceIdx((prev) => (prev + 1) % EYE_GLANCES.length);
        if (Math.random() > 0.45) {
          setHairWiggle(true);
          window.setTimeout(() => setHairWiggle(false), 450);
        }
      },
      state === 'creating' ? 380 : 2100,
    );
    return () => window.clearInterval(glanceInterval);
  }, [state]);

  const handleClick = () => {
    setWinkSide((prev) => (prev === 'right' ? 'left' : 'right'));
    setHairWiggle(true);
    window.setTimeout(() => {
      setWinkSide('none');
      setHairWiggle(false);
    }, 420);
  };

  let eyeOffset = EYE_GLANCES[glanceIdx];
  if (lookAt === 'down') eyeOffset = { x: 0, y: 2.4 };
  else if (lookAt === 'left') eyeOffset = { x: -2.4, y: 0 };
  else if (lookAt === 'right') eyeOffset = { x: 2.4, y: 0 };

  const isCreating = state === 'creating';
  const isActive = hovered || hairWiggle || isCreating;

  return (
    <span
      onMouseEnter={() => {
        setHovered(true);
        setHairWiggle(true);
      }}
      onMouseLeave={() => {
        setHovered(false);
        setHairWiggle(false);
      }}
      onClick={handleClick}
      className={`inline-flex shrink-0 cursor-pointer select-none items-center justify-center transition-transform duration-300 ${
        badge ? 'rounded-lg bg-white p-0.5 shadow-sm' : ''
      } ${isCreating ? 'animate-bounce' : hovered ? '-translate-y-0.5 scale-105' : ''} ${className}`}
      title="LinkStudio Mascot"
    >
      <svg
        viewBox="0 0 100 100"
        className="h-full w-full overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        {/* Main Body Silhouette (matching public/logo.png) */}
        <path
          d="M10 30 C8 55 9 78 21 89 C32 95 62 95 75 92 C78 91 78 88 73 82 L67 76 C75 74 89 70 93 64 C96 59 87 54 75 50 C81 40 85 28 80 23 C75 19 63 26 55 31 C51 18 46 8 40 8 C33 8 28 19 24 31 C16 25 10 23 10 30 Z"
          fill="#0B0B0E"
        />

        {/* Animated Top Hair Spikes Overlay */}
        <g
          style={{
            transformOrigin: '45px 32px',
            transform: isCreating
              ? `rotate(${glanceIdx % 2 === 0 ? -5 : 5}deg) scale(1.03)`
              : isActive
                ? 'rotate(-4deg) translateY(-1px)'
                : 'rotate(0deg)',
            transition: 'transform 260ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        >
          <path
            d="M23 32 C28 19 33 7 40 7 C47 7 51 19 56 32 C64 25 75 18 81 23 C85 27 81 38 75 49 L23 32 Z"
            fill="#0B0B0E"
          />
        </g>

        {/* Left Eye */}
        <g
          style={{
            transformOrigin: '36px 53px',
            transform:
              blinking || winkSide === 'left'
                ? 'scaleY(0.12)'
                : state === 'happy'
                  ? 'scaleY(0.7)'
                  : 'scaleY(1)',
            transition: 'transform 130ms ease-in-out',
          }}
        >
          <circle cx="36" cy="53" r="10.5" fill="#FFFFFF" />
          <circle
            cx={36 + eyeOffset.x}
            cy={53 + eyeOffset.y}
            r={isCreating ? '4.8' : '4.4'}
            fill="#0B0B0E"
            style={{ transition: 'cx 220ms ease, cy 220ms ease' }}
          />
          {isCreating && (
            <circle cx={34.5 + eyeOffset.x} cy={51 + eyeOffset.y} r="1.4" fill="#8CB4FF" />
          )}
        </g>

        {/* Right Eye */}
        <g
          style={{
            transformOrigin: '58px 48px',
            transform:
              blinking || winkSide === 'right'
                ? 'scaleY(0.12)'
                : state === 'happy'
                  ? 'scaleY(0.7)'
                  : 'scaleY(1)',
            transition: 'transform 130ms ease-in-out',
          }}
        >
          <circle cx="58" cy="48" r="10.5" fill="#FFFFFF" />
          <circle
            cx={58 + eyeOffset.x}
            cy={48 + eyeOffset.y}
            r={isCreating ? '4.8' : '4.4'}
            fill="#0B0B0E"
            style={{ transition: 'cx 220ms ease, cy 220ms ease' }}
          />
          {isCreating && (
            <circle cx={56.5 + eyeOffset.x} cy={46 + eyeOffset.y} r="1.4" fill="#8CB4FF" />
          )}
        </g>

        {/* Creating Sparkle Particles */}
        {isCreating && (
          <>
            <circle cx="14" cy="14" r="2.2" fill="#5B8DEF" className="animate-ping" />
            <circle cx="88" cy="14" r="2" fill="#34D399" className="animate-pulse" />
          </>
        )}
      </svg>
    </span>
  );
}

export function CreatingMascotLabel({ label = 'Creating' }: { label?: string }) {
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setDots((prev) => (prev % 3) + 1);
    }, 280);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="inline-flex items-center gap-2">
      <AnimatedLogoMascot state="creating" className="h-5 w-5" badge={false} />
      <span className="font-semibold tracking-tight">
        {label}
        {'.'.repeat(dots)}
      </span>
    </span>
  );
}
