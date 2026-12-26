'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SpendlyLogo } from '@/components/brand/spendly-logo';
import { Button } from '@/components/ui/button';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { authSignUpSchema } from '@/lib/validation';

export default function SignUpPage() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = authSignUpSchema.safeParse({ displayName, email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Please check your input.');
      return;
    }

    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const redirectTo =
        typeof window !== 'undefined'
          ? `${window.location.origin}/auth/callback`
          : undefined;

      const { data, error: authErr } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: redirectTo,
          data: { display_name: parsed.data.displayName },
        },
      });

      if (authErr) {
        setError(authErr.message);
        return;
      }

      if (data.session) {
        toast.success('Account created! Welcome to Spendly.');
        router.push('/dashboard');
      } else {
        setNeedsVerification(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create account.');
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
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--fg-primary)]">
              Create your Spendly account
            </h1>
            <p className="text-sm text-[var(--fg-muted)] mt-1">
              Free forever on Supabase Free Tier. Your financial data stays isolated with RLS.
            </p>
          </div>
        </div>

        <div className="surface-card p-6">
          {needsVerification ? (
            <div className="text-center space-y-3 py-2">
              <div className="mx-auto h-11 w-11 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <h2 className="text-base font-semibold">Check your email</h2>
              <p className="text-xs text-[var(--fg-muted)] leading-relaxed">
                We sent a confirmation link to <strong>{email}</strong>. Verify your address to sign in to your private Spendly workspace.
              </p>
              <Link
                href="/auth/login"
                className="inline-flex items-center justify-center h-9 px-4 rounded-xl bg-emerald-500 text-slate-950 text-xs font-semibold"
              >
                Back to Sign In
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSignUp} className="space-y-4" noValidate>
              <div>
                <label htmlFor="signup-name" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                  Full Name
                </label>
                <input
                  id="signup-name"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="signup-email" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                  Email
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                  Password
                </label>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2 text-xs text-red-500">
                  {error}
                </p>
              )}

              <Button type="submit" className="w-full" disabled={loading}>
                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                Create Account
              </Button>
            </form>
          )}
        </div>

        <p className="text-center text-xs text-[var(--fg-muted)]">
          Already have an account?{' '}
          <Link href="/auth/login" className="text-emerald-500 font-medium hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
