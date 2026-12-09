'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BarChart3, Eye, EyeOff, FolderKanban, Link2, QrCode, Smartphone } from 'lucide-react';
import { BitlyWordmark } from '@/frontend/components/BitlyIllustration';
import {
  formatFirebaseAuthError,
  resetPasswordWithEmail,
  signInWithEmail,
  signUpWithEmail,
  subscribeAuthState,
} from '@/frontend/lib/firebase-auth';

interface AuthSplitViewProps {
  mode: 'login' | 'signup';
}

function BitlyEcosystemIllustration() {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#F4F1EA] px-8 py-12">
      <div className="relative flex h-72 w-72 items-center justify-center">
        {/* Subtle connecting orbit rings */}
        <div className="absolute h-56 w-56 rounded-full border border-dashed border-[#2A5BD7]/30" />
        <div className="absolute h-36 w-36 rounded-full border border-[#2A5BD7]/20" />

        {/* Central Mascot Hub */}
        <div className="relative z-10 flex h-20 w-20 items-center justify-center rounded-full bg-white p-3 shadow-md ring-8 ring-white/80">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Brand logo" className="h-full w-full object-contain" />
        </div>

        {/* Top Node: Short Links */}
        <div className="absolute -top-1 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-[#E6E1D6] bg-white px-3 py-1.5 shadow-xs">
          <Link2 className="h-3.5 w-3.5 text-[#2A5BD7]" />
          <span className="text-[11px] font-semibold text-[#0B1736]">Short Links</span>
        </div>

        {/* Left Node: QR Codes */}
        <div className="absolute -left-4 top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-[#E6E1D6] bg-white px-3 py-1.5 shadow-xs">
          <QrCode className="h-3.5 w-3.5 text-[#EE6123]" />
          <span className="text-[11px] font-semibold text-[#0B1736]">QR Codes</span>
        </div>

        {/* Right Node: Analytics */}
        <div className="absolute -right-4 top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded-full border border-[#E6E1D6] bg-white px-3 py-1.5 shadow-xs">
          <BarChart3 className="h-3.5 w-3.5 text-[#2A5BD7]" />
          <span className="text-[11px] font-semibold text-[#0B1736]">Analytics</span>
        </div>

        {/* Bottom Left Node: Campaigns */}
        <div className="absolute bottom-2 left-2 flex items-center gap-1.5 rounded-full border border-[#E6E1D6] bg-white px-3 py-1.5 shadow-xs">
          <FolderKanban className="h-3.5 w-3.5 text-amber-600" />
          <span className="text-[11px] font-semibold text-[#0B1736]">UTM</span>
        </div>

        {/* Bottom Right Node: Link-in-Bio */}
        <div className="absolute bottom-2 right-0 flex items-center gap-1.5 rounded-full border border-[#E6E1D6] bg-white px-3 py-1.5 shadow-xs">
          <Smartphone className="h-3.5 w-3.5 text-emerald-600" />
          <span className="text-[11px] font-semibold text-[#0B1736]">Link-in-Bio</span>
        </div>
      </div>

      <p className="mt-8 max-w-xs text-center text-base font-bold tracking-tight text-[#0B1736]">
        Connect Bitly to the tools you use every day
      </p>
    </div>
  );
}

export function AuthSplitView({ mode }: AuthSplitViewProps) {
  const router = useRouter();
  const isLogin = mode === 'login';

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeAuthState((user) => {
      if (user) {
        router.replace('/dashboard');
      }
    });
    return () => unsub();
  }, [router]);

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter both your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (isLogin) {
        await signInWithEmail(email, password);
      } else {
        await signUpWithEmail(email, password, fullName);
      }
      router.replace('/dashboard');
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim()) {
      setErrorMsg('Enter your email address above first, then click "Forgot your password?".');
      return;
    }
    try {
      await resetPasswordWithEmail(email);
      setInfoMsg(`Password reset email sent to ${email.trim()}. Check your inbox.`);
    } catch (err) {
      setErrorMsg(formatFirebaseAuthError(err));
    }
  };

  return (
    <div className="grid min-h-screen w-full grid-cols-1 bg-white lg:grid-cols-[1.18fr_0.82fr]">
      {/* Left Auth Column */}
      <div className="flex flex-col justify-between px-6 py-7 sm:px-12 lg:px-16">
        <div>
          <Link href="/" aria-label="Home">
            <BitlyWordmark />
          </Link>
        </div>

        <div className="mx-auto my-8 w-full max-w-[400px]">
          <h1 className="text-2xl font-bold tracking-tight text-[#0B1736] sm:text-[26px]">
            {isLogin ? 'Log in and start sharing' : 'Create your account'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {isLogin ? (
              <>
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="font-semibold text-[#2A5BD7] hover:underline">
                  Sign up
                </Link>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <Link href="/login" className="font-semibold text-[#2A5BD7] hover:underline">
                  Log in
                </Link>
              </>
            )}
          </p>

          {/* Email + Password Form */}
          <form onSubmit={handleEmailSubmit} className="mt-6 space-y-4">
            {!isLogin && (
              <div>
                <label htmlFor="auth-fullname" className="block text-sm font-semibold text-[#0B1736]">
                  Full name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  autoComplete="name"
                  className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-sm font-semibold text-[#0B1736]">
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                placeholder="you@example.com"
                autoComplete="email"
                required
                className="mt-1.5 w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block text-sm font-semibold text-[#0B1736]">
                Password
              </label>
              <div className="relative mt-1.5">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder={isLogin ? 'Enter your password' : 'At least 6 characters'}
                  autoComplete={isLogin ? 'current-password' : 'new-password'}
                  required
                  minLength={6}
                  className="w-full rounded-md border border-[#CBD5E1] bg-white py-2.5 pl-3.5 pr-10 text-sm text-[#0B1736] placeholder-slate-400 transition focus:border-[#2A5BD7] focus:outline-none focus:ring-2 focus:ring-[#2A5BD7]/15"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {isLogin && (
                <div className="mt-1.5 flex justify-end">
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-xs font-medium text-[#2A5BD7] hover:underline"
                  >
                    Forgot your password?
                  </button>
                </div>
              )}
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-md border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div
                role="status"
                className="rounded-md border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
              >
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#262626] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? isLogin
                  ? 'Logging in...'
                  : 'Creating account...'
                : isLogin
                  ? 'Log In'
                  : 'Sign Up'}
            </button>
          </form>

          <p className="mt-4 text-[11px] leading-relaxed text-slate-500">
            By continuing, you agree to our workspace privacy rules and acceptable use guidelines.
          </p>
        </div>

        <div className="text-xs text-slate-400">
          Secured by Firebase Authentication
        </div>
      </div>

      {/* Right Warm Stone Ecosystem Panel */}
      <div className="hidden border-l border-[#EAE5DA] lg:block">
        <BitlyEcosystemIllustration />
      </div>
    </div>
  );
}
