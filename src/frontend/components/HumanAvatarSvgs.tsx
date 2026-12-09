'use client';

import React from 'react';

interface AvatarProps {
  className?: string;
}

/** Crisp illustrated SVG human portraits for social proof & live-activity cards */
export function HumanAvatar1({ className = 'h-9 w-9' }: AvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full`} role="img" aria-label="Creator portrait">
      <rect width="64" height="64" fill="#1E293B" />
      <circle cx="32" cy="60" r="22" fill="#3B82F6" />
      <circle cx="32" cy="27" r="12" fill="#F1C27D" />
      <path d="M20 25 C20 14, 44 14, 44 25 C40 20, 24 20, 20 25 Z" fill="#1E1B18" />
      <circle cx="27.5" cy="27" r="1.4" fill="#111827" />
      <circle cx="36.5" cy="27" r="1.4" fill="#111827" />
      <path d="M28 32 Q32 35 36 32" fill="none" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function HumanAvatar2({ className = 'h-9 w-9' }: AvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full`} role="img" aria-label="Engineer portrait">
      <rect width="64" height="64" fill="#312E81" />
      <circle cx="32" cy="60" r="22" fill="#E2E8F0" />
      <path d="M18 32 C18 12, 46 12, 46 32 L46 44 L18 44 Z" fill="#451A03" />
      <circle cx="32" cy="28" r="11.5" fill="#F5CBA7" />
      <path d="M20 24 Q32 16 44 24" fill="#451A03" />
      <circle cx="28" cy="28" r="1.4" fill="#111827" />
      <circle cx="36" cy="28" r="1.4" fill="#111827" />
      <path d="M28.5 33 Q32 35.5 35.5 33" fill="none" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HumanAvatar3({ className = 'h-9 w-9' }: AvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full`} role="img" aria-label="Founder portrait">
      <rect width="64" height="64" fill="#0F172A" />
      <circle cx="32" cy="60" r="22" fill="#10B981" />
      <circle cx="32" cy="27" r="12" fill="#C68642" />
      <path d="M20 24 C20 13, 44 13, 44 24 L42 21 L22 21 Z" fill="#09090B" />
      {/* Glasses */}
      <rect x="23" y="24" width="7.5" height="5.5" rx="1.5" fill="none" stroke="#111827" strokeWidth="1.5" />
      <rect x="33.5" y="24" width="7.5" height="5.5" rx="1.5" fill="none" stroke="#111827" strokeWidth="1.5" />
      <line x1="30.5" y1="26.5" x2="33.5" y2="26.5" stroke="#111827" strokeWidth="1.4" />
      <circle cx="26.8" cy="26.8" r="1.2" fill="#111827" />
      <circle cx="37.2" cy="26.8" r="1.2" fill="#111827" />
      <path d="M28 33 Q32 35.5 36 33" fill="none" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HumanAvatar4({ className = 'h-9 w-9' }: AvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full`} role="img" aria-label="Designer portrait">
      <rect width="64" height="64" fill="#1E1B4B" />
      <circle cx="32" cy="60" r="22" fill="#F43F5E" />
      <circle cx="32" cy="27" r="12" fill="#FFDBAC" />
      <path d="M20 26 C18 14, 46 14, 44 26 C40 19, 24 19, 20 26 Z" fill="#92400E" />
      <circle cx="27.5" cy="27" r="1.4" fill="#111827" />
      <circle cx="36.5" cy="27" r="1.4" fill="#111827" />
      <path d="M28.5 32.5 Q32 35 35.5 32.5" fill="none" stroke="#111827" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HumanAvatar5({ className = 'h-9 w-9' }: AvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full`} role="img" aria-label="Marketer portrait">
      <rect width="64" height="64" fill="#064E3B" />
      <circle cx="32" cy="60" r="22" fill="#F59E0B" />
      <path d="M18 35 C16 12, 48 12, 46 35 L46 46 L18 46 Z" fill="#18181B" />
      <circle cx="32" cy="28" r="11.5" fill="#8D5524" />
      <path d="M20 24 Q32 15 44 24" fill="#18181B" />
      <circle cx="28" cy="28" r="1.4" fill="#111827" />
      <circle cx="36" cy="28" r="1.4" fill="#111827" />
      <path d="M28 33 Q32 36 36 33" fill="none" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function HumanAvatar6({ className = 'h-10 w-10' }: AvatarProps) {
  return (
    <svg viewBox="0 0 64 64" className={`${className} rounded-full`} role="img" aria-label="Member portrait">
      <rect width="64" height="64" fill="#E2E8F0" />
      <circle cx="32" cy="60" r="22" fill="#1E293B" />
      <circle cx="32" cy="27" r="12" fill="#F1C27D" />
      <path d="M20 25 C20 14, 44 14, 44 25 C38 20, 26 20, 20 25 Z" fill="#27272A" />
      <circle cx="27.5" cy="27" r="1.4" fill="#111827" />
      <circle cx="36.5" cy="27" r="1.4" fill="#111827" />
      <path d="M28 32.5 Q32 35.5 36 32.5" fill="none" stroke="#111827" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
