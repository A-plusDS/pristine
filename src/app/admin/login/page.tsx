'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Lock, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { PristineInlineLoader, PristineLoader } from '@/components/PristineLoader';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin';
  const mfaPrompt = searchParams.get('mfa') === 'required';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const supabaseReady = isSupabaseConfigured();

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!supabaseReady) {
      setError('Supabase Auth is not configured in environment variables yet.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        setError(signInErr.message);
        setLoading(false);
        return;
      }

      const { data: factors } = await supabase.auth.mfa.listFactors();
      const totpFactor = factors?.totp?.find((f) => f.status === 'verified');

      if (totpFactor) {
        const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
          factorId: totpFactor.id,
        });
        if (chErr || !challenge) {
          setError(chErr?.message ?? 'Could not initiate MFA challenge.');
          setLoading(false);
          return;
        }
        setFactorId(totpFactor.id);
        setChallengeId(challenge.id);
        setLoading(false);
        return;
      }

      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Sign-in failed. Please verify your credentials.');
      setLoading(false);
    }
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!factorId || !challengeId) return;
    setError(null);
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error: verifyErr } = await supabase.auth.mfa.verify({
        factorId,
        challengeId,
        code: mfaCode.trim(),
      });
      if (verifyErr) {
        setError(verifyErr.message);
        setLoading(false);
        return;
      }
      router.push(nextPath);
      router.refresh();
    } catch {
      setError('Invalid verification code.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F6F6] px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-border-subtle bg-white p-8 shadow-md">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="compact" />
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-surface-accent-subtle px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-burnt-orange">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Portal Access
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold text-brand-charcoal">
            {factorId ? 'Two-Factor Verification' : 'Sign in to Admin'}
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">
            Authorized Pristine Fashion Closet staff and owners only.
          </p>
        </div>

        {mfaPrompt && !factorId && (
          <div className="mt-4 rounded-sm bg-status-warning-bg px-3.5 py-2.5 text-xs text-status-warning">
            Multi-factor authentication (2FA) is required for administrative access.
          </div>
        )}

        {!supabaseReady && (
          <div className="mt-4 rounded-sm border border-border-default bg-surface-warm p-3.5 text-xs text-ink-secondary">
            Configure <code>NEXT_PUBLIC_SUPABASE_URL</code>,{' '}
            <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, and run{' '}
            <code>npm run db:create-admin</code> to provision owner/staff logins.
          </div>
        )}

        {error && (
          <div className="mt-4 rounded-sm bg-status-error-bg px-3.5 py-2.5 text-xs text-status-error">
            {error}
          </div>
        )}

        {factorId ? (
          <form onSubmit={handleVerifyMfa} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                Authenticator Code (6 digits)
              </label>
              <input
                type="text"
                inputMode="numeric"
                required
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                placeholder="000000"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-center font-mono text-base tracking-[0.3em] focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange disabled:opacity-50"
            >
              {loading ? (
                <>
                  <PristineInlineLoader />
                  <span>Verifying</span>
                </>
              ) : (
                'Verify & Enter Dashboard'
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleSignIn} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                Work Email
              </label>
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@pristinefashioncloset.com"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                Password
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !supabaseReady}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange disabled:opacity-50"
            >
              {loading ? (
                <>
                  <PristineInlineLoader />
                  <span>Signing In</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  Sign In
                </>
              )}
            </button>
          </form>
        )}

        <div className="mt-6 border-t border-border-subtle pt-4 text-center">
          <Link href="/" className="text-xs font-medium text-ink-secondary hover:text-brand-terracotta">
            ← Return to Public Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F6F6F6] px-4">
          <PristineLoader size="md" label="Opening Pristine Admin..." />
        </div>
      }
    >
      <AdminLoginForm />
    </Suspense>
  );
}
