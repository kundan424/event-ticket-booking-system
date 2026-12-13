import { useState, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

/**
 * Centered sign-in page with hairline border elevation and quick demo credentials.
 */
export function LoginPage() {
  const navigate = useNavigate();
  const { isAuthenticated, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login({ email: email.trim(), password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#ffffff] text-[#262626]">
      <header className="border-b border-[#e5e7eb] bg-[#ffffff]">
        <div className="mx-auto flex min-h-[64px] max-w-[1200px] items-center justify-between px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-[15px] font-medium tracking-[-0.01em] text-[#262626]"
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full bg-[#ff4d00]"
            />
            Event Ticket Booking
          </Link>
          <Link
            to="/register"
            className="rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-4 py-1.5 text-[13px] font-medium text-[#262626] transition-colors hover:bg-[#ffffff]"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="blueprint-dots flex flex-1 items-center justify-center px-6 py-12">
        <section className="w-full max-w-[440px] rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-7 shadow-[var(--shadow-xl-2)] sm:p-8">
          <p className="eyebrow-label flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-[#ff4d00]"
            />
            Member Access
          </p>
          <h1 className="font-display mt-2 text-[32px] leading-[1.15] tracking-[-0.005em] text-[#262626]">
            Sign In
          </h1>
          <p className="mt-1.5 text-[14px] text-[#727272]">
            Access upcoming events and your ticket bookings.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-[8px] border border-[#ff4d00]/35 bg-[#fcddcc]/35 px-4 py-3 text-[14px] text-[#262626]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="login-email"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2.5 text-[14px] text-[#262626] placeholder:text-[#c7c7c7] focus:border-[#ff4d00] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block font-mono text-[11px] font-medium uppercase tracking-[0.02em] text-[#727272]"
              >
                Password
              </label>
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 w-full rounded-[8px] border border-[#e5e7eb] bg-[#ffffff] px-3.5 py-2.5 text-[14px] text-[#262626] placeholder:text-[#c7c7c7] focus:border-[#ff4d00] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#ff4d00] px-5 py-3 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500] disabled:opacity-50"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 border-t border-[#e5e7eb] pt-5">
            <p className="eyebrow-label">Quick Demo Credentials</p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEmail('user@example.com');
                  setPassword('password123');
                }}
                className="rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-3 py-2 font-mono text-[12px] font-medium text-[#262626] transition-colors hover:bg-[#ffffff]"
              >
                Demo User
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@example.com');
                  setPassword('adminpass123');
                }}
                className="rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-3 py-2 font-mono text-[12px] font-medium text-[#262626] transition-colors hover:bg-[#ffffff]"
              >
                Demo Admin
              </button>
            </div>
          </div>

          <p className="mt-5 text-center text-[14px] text-[#727272]">
            Need an account?{' '}
            <Link
              to="/register"
              className="font-medium text-[#ff4d00] underline-offset-4 hover:underline"
            >
              Create one
            </Link>
          </p>
        </section>
      </main>
    </div>
  );
}
