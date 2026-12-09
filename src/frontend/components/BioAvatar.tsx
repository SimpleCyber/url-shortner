'use client';

import React, { useState } from 'react';
import type { BioAvatarType } from '@/shared/types';
import {
  HumanAvatar1,
  HumanAvatar2,
  HumanAvatar3,
  HumanAvatar4,
  HumanAvatar5,
  HumanAvatar6,
} from '@/frontend/components/HumanAvatarSvgs';
import { SiteFavicon } from '@/frontend/components/SiteFavicon';

export const BIO_PRESET_AVATARS = [
  { id: 'avatar-1', label: 'Alex', Component: HumanAvatar1 },
  { id: 'avatar-2', label: 'Priya', Component: HumanAvatar2 },
  { id: 'avatar-3', label: 'Marcus', Component: HumanAvatar3 },
  { id: 'avatar-4', label: 'Elena', Component: HumanAvatar4 },
  { id: 'avatar-5', label: 'Devon', Component: HumanAvatar5 },
  { id: 'avatar-6', label: 'Mateo', Component: HumanAvatar6 },
] as const;

export function BioAvatar({
  title,
  accentColor,
  avatarType = 'initial',
  avatarValue,
  fallbackWebsiteUrl,
  sizeClass = 'h-20 w-20',
  textSizeClass = 'text-3xl',
}: {
  title: string;
  accentColor: string;
  avatarType?: BioAvatarType;
  avatarValue?: string;
  fallbackWebsiteUrl?: string;
  sizeClass?: string;
  textSizeClass?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const initial = (title.trim().charAt(0) || 'L').toUpperCase();

  if (avatarType === 'upload' && avatarValue && failedUrl !== avatarValue) {
    return (
      <div
        className={`relative overflow-hidden rounded-full bg-white shadow-lg ring-4 ring-white/25 ${sizeClass}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={avatarValue}
          alt={title || 'Bio avatar'}
          onError={() => setFailedUrl(avatarValue)}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  if (avatarType === 'preset') {
    const preset =
      BIO_PRESET_AVATARS.find((item) => item.id === avatarValue) ?? BIO_PRESET_AVATARS[0];
    const AvatarSvg = preset.Component;
    return (
      <div
        className={`relative overflow-hidden rounded-full shadow-lg ring-4 ring-white/25 ${sizeClass}`}
      >
        <AvatarSvg className="h-full w-full" />
      </div>
    );
  }

  if (avatarType === 'favicon') {
    const targetUrl = (avatarValue || fallbackWebsiteUrl || '').trim();
    return (
      <div
        className={`flex items-center justify-center rounded-full border border-slate-200/80 bg-white p-3 shadow-lg ring-4 ring-white/25 ${sizeClass}`}
      >
        <SiteFavicon url={targetUrl} className="h-full w-full" />
      </div>
    );
  }

  return (
    <div
      style={{ backgroundColor: accentColor }}
      className={`flex items-center justify-center rounded-full font-extrabold text-white shadow-lg ring-4 ring-white/25 ${sizeClass} ${textSizeClass}`}
    >
      {initial}
    </div>
  );
}
