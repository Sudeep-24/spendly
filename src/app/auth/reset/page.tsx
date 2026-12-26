'use client';

import { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { SpendlyLogo } from '@/components/brand/spendly-logo';
import { Button } from '@/components/ui/button';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';

export default function ResetPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter a valid email address.');
      return;
    }
    if (!isSupabaseConfigured()) {
      setError('Supabase is not configured in this environment.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/settings`,
      });
      if (resetErr) {
        setError(resetErr.message);
        return;
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center gap-3">
          <Link href="/">
            <SpendlyLogo />
          </Link>
          <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
        </div>

        <div className="surface-card p-6">
          {sent ? (
            <div className="text-center space-y-3 py-2">
              <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto" />
              <p className="text-sm font-medium">Reset link sent</p>
              <p className="text-xs text-[var(--fg-muted)]">
                If an account exists for <strong>{email}</strong>, check your inbox for recovery instructions.
              </p>
              <Link href="/auth/login" className="text-xs font-medium text-emerald-500 hover:underline">
                Return to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleReset} className="space-y-4">
              <div>
                <label htmlFor="reset-email" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                />
              </div>
              {error && <p className="text-xs text-red-500">{error}</p>}
              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Send Reset Link
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-[var(--fg-muted)]">
          <Link href="/auth/login" className="text-emerald-500 hover:underline">
            Back to Sign In
          </Link>
        </p>
      </div>
    </div>
  );
}
