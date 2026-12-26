'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SpendlyLogo } from '@/components/brand/spendly-logo';
import { useFinance } from '@/components/providers/finance-provider';
import { Button } from '@/components/ui/button';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import { authSignInSchema } from '@/lib/validation';

export default function LoginPage() {
  const router = useRouter();
  const { enterDemoMode } = useFinance();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = authSignInSchema.safeParse({ email, password });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? 'Invalid credentials.');
      return;
    }

    if (!isSupabaseConfigured()) {
      setError('Supabase environment variables are not configured. Explore Demo Mode instead.');
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (authErr) {
        setError(authErr.message);
        return;
      }

      toast.success('Welcome back to Spendly!');
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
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
              Sign in to Spendly
            </h1>
            <p className="text-sm text-[var(--fg-muted)] mt-1">
              Access your personal finance workspace synced with Supabase.
            </p>
          </div>
        </div>

        <div className="surface-card p-6 space-y-4">
          <form onSubmit={handleSignIn} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className="block text-xs font-medium text-[var(--fg-secondary)] mb-1.5">
                Email
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full h-10 px-3 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-sm text-[var(--fg-primary)] focus:border-emerald-500 focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="login-password" className="text-xs font-medium text-[var(--fg-secondary)]">
                  Password
                </label>
                <Link href="/auth/reset" className="text-xs text-emerald-500 hover:underline">
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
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
              Sign In
            </Button>
          </form>

          <div className="relative py-1">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[var(--border-subtle)]" />
            </div>
            <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
              <span className="bg-[var(--bg-surface)] px-2 text-[var(--fg-muted)]">or</span>
            </div>
          </div>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => {
              enterDemoMode();
              router.push('/dashboard');
            }}
          >
            Explore Demo Without Account
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        <p className="text-center text-xs text-[var(--fg-muted)]">
          Don&apos;t have an account?{' '}
          <Link href="/auth/signup" className="text-emerald-500 font-medium hover:underline">
            Create one for free
          </Link>
        </p>
      </div>
    </div>
  );
}
