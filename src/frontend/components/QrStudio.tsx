'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Download, QrCode, RefreshCw } from 'lucide-react';
import {
  DEFAULT_QR_CONFIG,
  HEX_COLOR_REGEX,
  QR_MAX_SIZE,
  QR_MIN_SIZE,
} from '@/shared/constants';
import { isValidQrTarget } from '@/shared/validation';
import type { LinkDTO } from '@/shared/types';
import { apiClient, formatShortUrl } from '@/frontend/lib/api-client';

export function QrStudio() {
  const [links, setLinks] = useState<LinkDTO[]>([]);
  const [sourceMode, setSourceMode] = useState<'link' | 'custom'>('custom');
  const [selectedAlias, setSelectedAlias] = useState('');
  const [customTarget, setCustomTarget] = useState('https://example.com');
  const [fgColor, setFgColor] = useState<string>(DEFAULT_QR_CONFIG.fgColor);
  const [bgColor, setBgColor] = useState<string>(DEFAULT_QR_CONFIG.bgColor);
  const [size, setSize] = useState<number>(DEFAULT_QR_CONFIG.size);

  useEffect(() => {
    let active = true;
    apiClient
      .listLinks()
      .then((res) => {
        if (!active) return;
        setLinks(res.links);
        if (res.links.length > 0) {
          setSelectedAlias(res.links[0].alias);
          setSourceMode('link');
        }
      })
      .catch(() => {
        // Ignore if links fail to load; custom mode still works
      });
    return () => {
      active = false;
    };
  }, []);

  const effectiveTarget = sourceMode === 'link' ? selectedAlias : customTarget.trim();
  const isTargetValid = useMemo(() => isValidQrTarget(effectiveTarget), [effectiveTarget]);
  const isFgValid = HEX_COLOR_REGEX.test(fgColor);
  const isBgValid = HEX_COLOR_REGEX.test(bgColor);
  const clampedSize = Math.min(QR_MAX_SIZE, Math.max(QR_MIN_SIZE, size));
  const canRender = isTargetValid && isFgValid && isBgValid;

  const previewUrl = canRender
    ? apiClient.buildQrUrl({
        target: effectiveTarget,
        format: 'svg',
        fg: fgColor,
        bg: bgColor,
        size: clampedSize,
      })
    : null;

  const svgDownloadUrl = canRender
    ? apiClient.buildQrUrl({
        target: effectiveTarget,
        format: 'svg',
        fg: fgColor,
        bg: bgColor,
        size: clampedSize,
        download: true,
      })
    : '#';

  const pngDownloadUrl = canRender
    ? apiClient.buildQrUrl({
        target: effectiveTarget,
        format: 'png',
        fg: fgColor,
        bg: bgColor,
        size: clampedSize,
        download: true,
      })
    : '#';

  const resetDefaults = () => {
    setFgColor(DEFAULT_QR_CONFIG.fgColor);
    setBgColor(DEFAULT_QR_CONFIG.bgColor);
    setSize(DEFAULT_QR_CONFIG.size);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">QR Code Studio</h1>
        <p className="text-sm text-slate-600">
          Generate customizable SVG &amp; PNG QR codes for any short link or custom URL.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Configuration Card */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          {/* Source Toggle */}
          <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSourceMode('link')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                sourceMode === 'link'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Workspace Short Link
            </button>
            <button
              type="button"
              onClick={() => setSourceMode('custom')}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                sourceMode === 'custom'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Custom URL
            </button>
          </div>

          {sourceMode === 'link' ? (
            <div>
              <label
                htmlFor="qr-link-select"
                className="block text-sm font-semibold text-slate-800"
              >
                Select short link
              </label>
              {links.length > 0 ? (
                <select
                  id="qr-link-select"
                  value={selectedAlias}
                  onChange={(e) => setSelectedAlias(e.target.value)}
                  className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
                >
                  {links.map((link) => (
                    <option key={link.id} value={link.alias}>
                      /r/{link.alias} — {link.title || link.destinationUrl}
                    </option>
                  ))}
                </select>
              ) : (
                <p className="mt-2 rounded-xl border border-dashed border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
                  No short links in this workspace yet. Switch to Custom URL or create a short
                  link first.
                </p>
              )}
            </div>
          ) : (
            <div>
              <label
                htmlFor="qr-custom-url"
                className="block text-sm font-semibold text-slate-800"
              >
                Destination URL
              </label>
              <input
                id="qr-custom-url"
                type="url"
                value={customTarget}
                onChange={(e) => setCustomTarget(e.target.value)}
                placeholder="https://example.com/promo"
                className="mt-2 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
              />
              {customTarget.trim().length > 0 && !isTargetValid && (
                <p className="mt-1 text-xs text-rose-600">
                  Enter a valid http:// or https:// URL.
                </p>
              )}
            </div>
          )}

          {/* Colors */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Foreground color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Foreground color picker"
                  value={isFgValid ? fgColor : DEFAULT_QR_CONFIG.fgColor}
                  onChange={(e) => setFgColor(e.target.value.toUpperCase())}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                />
                <input
                  type="text"
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                  maxLength={7}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>
              {!isFgValid && (
                <p className="mt-1 text-xs text-rose-600">Must be #RRGGBB hex</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Background color
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  type="color"
                  aria-label="Background color picker"
                  value={isBgValid ? bgColor : DEFAULT_QR_CONFIG.bgColor}
                  onChange={(e) => setBgColor(e.target.value.toUpperCase())}
                  className="h-10 w-12 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5"
                />
                <input
                  type="text"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  maxLength={7}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-[#2A5BD7] focus:outline-none"
                />
              </div>
              {!isBgValid && (
                <p className="mt-1 text-xs text-rose-600">Must be #RRGGBB hex</p>
              )}
            </div>
          </div>

          {/* Size */}
          <div>
            <div className="flex items-center justify-between">
              <label htmlFor="qr-size-range" className="text-xs font-semibold text-slate-700">
                Export resolution
              </label>
              <span className="font-mono text-xs font-semibold text-slate-900">
                {clampedSize} × {clampedSize} px
              </span>
            </div>
            <input
              id="qr-size-range"
              type="range"
              min={QR_MIN_SIZE}
              max={QR_MAX_SIZE}
              step={32}
              value={clampedSize}
              onChange={(e) => setSize(Number(e.target.value))}
              className="mt-2 w-full accent-[#2A5BD7]"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Reset defaults
            </button>
          </div>
        </div>

        {/* Live Preview & Downloads */}
        <div className="flex flex-col items-center justify-between rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm">
          <div className="w-full">
            <h2 className="text-sm font-bold text-slate-900">Live Preview</h2>
            <p className="mt-0.5 truncate font-mono text-xs text-slate-500">
              {sourceMode === 'link' && selectedAlias
                ? formatShortUrl(`/r/${selectedAlias}`)
                : effectiveTarget || 'Enter a target'}
            </p>
          </div>

          <div className="my-6 flex h-56 w-56 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 p-4">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="QR code preview"
                className="h-full w-full rounded-xl object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-2 text-slate-400">
                <QrCode className="h-10 w-10" />
                <span className="text-xs">Enter valid URL or alias</span>
              </div>
            )}
          </div>

          <div className="grid w-full grid-cols-2 gap-3">
            <a
              href={svgDownloadUrl}
              aria-disabled={!canRender}
              className={`inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-50 ${
                !canRender ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <Download className="h-4 w-4" />
              SVG
            </a>
            <a
              href={pngDownloadUrl}
              aria-disabled={!canRender}
              className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#2A5BD7] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#1E46B3] ${
                !canRender ? 'pointer-events-none opacity-50' : ''
              }`}
            >
              <Download className="h-4 w-4" />
              PNG
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
