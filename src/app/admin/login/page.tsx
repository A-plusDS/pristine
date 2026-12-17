'use client';

import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '@/components/BrandLogo';
import { PristineInlineLoader, PristineLoader } from '@/components/PristineLoader';
import { createSupabaseBrowserClient, isSupabaseConfigured } from '@/lib/supabase/client';

type LoginViewMode = 'login' | 'forgot' | 'recovery';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get('next') || '/admin';
  const mfaPrompt = searchParams.get('mfa') === 'required';
  const recoveryParam = searchParams.get('recovery') === '1';

  const [viewMode, setViewMode] = useState<LoginViewMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mfaCode, setMfaCode] = useState('');
  const [factorId, setFactorId] = useState<string | null>(null);
  const [challengeId, setChallengeId] = useState<string | null>(null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [recoveryMfaFactorId, setRecoveryMfaFactorId] = useState<string | null>(null);
  const [recoveryMfaCode, setRecoveryMfaCode] = useState('');
  const [recoveryEmail, setRecoveryEmail] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const recoveryCheckInFlightRef = useRef(false);

  const supabaseReady = isSupabaseConfigured();

  const enterRecoveryMode = useCallback(async () => {
    if (!supabaseReady || recoveryCheckInFlightRef.current) return;
    recoveryCheckInFlightRef.current = true;
    setError(null);
    const supabase = createSupabaseBrowserClient();

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const statusRes = await fetch('/api/admin/auth/recovery-status', { cache: 'no-store' });
      const statusData = (await statusRes.json().catch(() => null)) as {
        ok?: boolean;
        isAdmin?: boolean;
        email?: string;
      } | null;

      if (!statusRes.ok || !statusData?.isAdmin) {
        await supabase.auth.signOut({ scope: 'local' });
        setError('This account is not authorized as an active store admin.');
        setViewMode('login');
        return;
      }

      if (statusData.email) {
        setRecoveryEmail(statusData.email);
        setEmail(statusData.email);
      }

      // Require TOTP verification ONLY if this admin already has a verified authenticator factor
      const [{ data: factors }, { data: aalData }] = await Promise.all([
        supabase.auth.mfa.listFactors(),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);
      const verifiedTotp = factors?.totp?.find((f) => f.status === 'verified');

      if (verifiedTotp && aalData?.currentLevel !== 'aal2') {
        setRecoveryMfaFactorId(verifiedTotp.id);
      } else {
        setRecoveryMfaFactorId(null);
      }

      setViewMode('recovery');
    } catch {
      setError('Could not verify your password recovery session. Request a fresh reset link.');
    } finally {
      recoveryCheckInFlightRef.current = false;
    }
  }, [supabaseReady]);

  useEffect(() => {
    if (!supabaseReady) return;
    const supabase = createSupabaseBrowserClient();

    const hasHashRecovery =
      typeof window !== 'undefined' && window.location.hash.includes('type=recovery');

    if (recoveryParam || hasHashRecovery) {
      void enterRecoveryMode();
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        void enterRecoveryMode();
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [supabaseReady, recoveryParam, enterRecoveryMode]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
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

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (!email.trim()) {
      setError('Please enter your admin work email address.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? 'Could not send reset link right now.');
        return;
      }
      setNotice(
        data.message ??
          'If an active admin account matches that email, a password reset link has been sent.'
      );
    } catch {
      setError('Network error while requesting password reset.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecoveryUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    if (newPassword.length < 12) {
      setError('New password must be at least 12 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter cleanly.');
      return;
    }
    if (recoveryMfaFactorId && recoveryMfaCode.trim().length < 6) {
      setError('Enter the 6-digit code from your authenticator app.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();

      // Re-verify active admin role on server before applying password change
      const statusRes = await fetch('/api/admin/auth/recovery-status', { cache: 'no-store' });
      const statusData = (await statusRes.json().catch(() => null)) as {
        ok?: boolean;
        isAdmin?: boolean;
      } | null;
      if (!statusRes.ok || !statusData?.isAdmin) {
        await supabase.auth.signOut({ scope: 'local' });
        setError('Unauthorized or expired recovery session. Please request a fresh link.');
        setViewMode('login');
        return;
      }

      // Require 2FA verification if and only if an authenticator app is verified on this admin
      if (recoveryMfaFactorId) {
        const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
          factorId: recoveryMfaFactorId,
        });
        if (chErr || !challenge) {
          setError(chErr?.message ?? 'Could not start authenticator verification.');
          return;
        }
        const { error: mfaErr } = await supabase.auth.mfa.verify({
          factorId: recoveryMfaFactorId,
          challengeId: challenge.id,
          code: recoveryMfaCode.trim(),
        });
        if (mfaErr) {
          setError(mfaErr.message || 'Invalid authenticator code.');
          return;
        }
      }

      const { error: updateErr } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (updateErr) {
        setError(updateErr.message);
        return;
      }

      await supabase.auth.signOut({ scope: 'local' });
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', '/admin/login');
      }

      setNewPassword('');
      setConfirmPassword('');
      setRecoveryMfaCode('');
      setRecoveryMfaFactorId(null);
      setPassword('');
      setViewMode('login');
      setNotice('Password updated cleanly. Sign in now with your new password.');
    } catch {
      setError('Could not update password. Your reset link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  const headingTitle = factorId
    ? 'Two-Factor Verification'
    : viewMode === 'forgot'
    ? 'Reset Admin Password'
    : viewMode === 'recovery'
    ? 'Set New Admin Password'
    : 'Sign in to Admin';

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F6F6] px-4 py-12">
      <div className="w-full max-w-md rounded-lg border border-border-subtle bg-white p-8 shadow-md">
        <div className="flex flex-col items-center text-center">
          <BrandLogo variant="compact" />
          <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-surface-accent-subtle px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-brand-burnt-orange">
            <ShieldCheck className="h-3.5 w-3.5" /> Admin Portal Access
          </p>
          <h1 className="mt-3 font-display text-2xl font-bold text-brand-charcoal">
            {headingTitle}
          </h1>
          <p className="mt-1 text-xs text-ink-secondary">
            {viewMode === 'recovery' && recoveryEmail
              ? `Resetting credentials for ${recoveryEmail}`
              : 'Authorized Pristine Fashion Closet staff and owners only.'}
          </p>
        </div>

        {mfaPrompt && !factorId && viewMode === 'login' && (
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

        {notice && (
          <div className="mt-4 rounded-sm bg-status-success-bg px-3.5 py-2.5 text-xs text-status-success">
            {notice}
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
        ) : viewMode === 'forgot' ? (
          <form onSubmit={handleForgotSubmit} className="mt-6 space-y-4">
            <p className="text-xs leading-relaxed text-ink-secondary">
              Enter your registered admin work email. Only active store admins receive a one-time
              recovery link in their inbox.
            </p>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                Admin Work Email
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
            <button
              type="submit"
              disabled={loading || !supabaseReady}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange disabled:opacity-50"
            >
              {loading ? (
                <>
                  <PristineInlineLoader />
                  <span>Sending Reset Link</span>
                </>
              ) : (
                <>
                  <Mail className="h-3.5 w-3.5" />
                  Send Recovery Email
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setNotice(null);
                setViewMode('login');
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-ink-secondary hover:text-brand-charcoal"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Sign In
            </button>
          </form>
        ) : viewMode === 'recovery' ? (
          <form onSubmit={handleRecoveryUpdatePassword} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                New Password (min 12 characters)
              </label>
              <input
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Create a strong new password"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-brand-charcoal">
                Confirm New Password
              </label>
              <input
                type="password"
                required
                minLength={12}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your new password"
                className="mt-1.5 h-11 w-full rounded-sm border border-border-default bg-surface-warm/50 px-3.5 text-sm focus:border-brand-terracotta focus:bg-white focus:outline-none"
              />
            </div>

            {recoveryMfaFactorId && (
              <div className="rounded-sm border border-brand-terracotta/25 bg-surface-accent-subtle/40 p-3">
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Authenticator Verification Required (2FA Enabled)
                </label>
                <p className="mt-0.5 text-[11px] text-ink-secondary">
                  Enter the 6-digit code from your authenticator app to authorize this password
                  change.
                </p>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={recoveryMfaCode}
                  onChange={(e) => setRecoveryMfaCode(e.target.value)}
                  placeholder="000000"
                  className="mt-2 h-10 w-full rounded-sm border border-border-default bg-white px-3 text-center font-mono text-sm tracking-[0.28em] focus:border-brand-terracotta focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-md bg-brand-terracotta text-xs font-semibold uppercase tracking-[0.14em] text-white hover:bg-brand-burnt-orange disabled:opacity-50"
            >
              {loading ? (
                <>
                  <PristineInlineLoader />
                  <span>Updating Password</span>
                </>
              ) : (
                <>
                  <KeyRound className="h-3.5 w-3.5" />
                  Save New Password
                </>
              )}
            </button>
            <button
              type="button"
              onClick={async () => {
                setError(null);
                setNotice(null);
                if (supabaseReady) {
                  await createSupabaseBrowserClient().auth.signOut({ scope: 'local' });
                }
                if (typeof window !== 'undefined') {
                  window.history.replaceState(null, '', '/admin/login');
                }
                setViewMode('login');
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 pt-1 text-xs font-medium text-ink-secondary hover:text-brand-charcoal"
            >
              Cancel &amp; Return to Sign In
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
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-brand-charcoal">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setNotice(null);
                    setViewMode('forgot');
                  }}
                  className="text-[11px] font-semibold text-brand-burnt-orange hover:underline"
                >
                  Forgot / Change Password?
                </button>
              </div>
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
