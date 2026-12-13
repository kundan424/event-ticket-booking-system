import { useState, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

/**
 * Botanical-themed login page with quick demo User/Admin credential helpers.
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
    <div className="flex min-h-screen flex-col bg-[#fffefc] text-[#222222]">
      <header className="border-b border-[#efeeeb] bg-[#fffefc]">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between px-5 py-4 sm:px-7">
          <Link
            to="/"
            className="font-display text-[23px] tracking-[-0.01em] text-[#0f3e17]"
          >
            Event Ticket Booking
          </Link>
          <Link
            to="/register"
            className="rounded-full bg-[#e1f4df] px-4 py-1.5 text-xs font-medium text-[#0f3e17] transition-colors hover:bg-[#cfe7d3]"
          >
            Create Account
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 items-center px-5 py-10 sm:px-7">
        <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="flex flex-col justify-between rounded-[14px] bg-[#e1f4df] p-7 sm:p-[42px] lg:col-span-6">
            <div className="space-y-4">
              <span className="eyebrow-label inline-block rounded-full bg-[#fffefc] px-3.5 py-1.5">
                Live Events &amp; Ticketing
              </span>
              <h2 className="font-display text-[40px] leading-[1.15] tracking-[-0.02em] text-[#0f3e17] sm:text-[52px]">
                Reserve your seat with calm clarity.
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-[#222222]">
                Browse upcoming concerts, conferences, sports, and theatre
                events. Lock in instant seat reservations or manage your
                bookings anytime.
              </p>
            </div>

            <div className="mt-8 rounded-[14px] bg-[#cfe7d3] p-5 text-sm text-[#0f3e17]">
              <p className="eyebrow-label">What&apos;s Included</p>
              <ul className="mt-3 space-y-1.5 text-sm font-light text-[#222222]">
                <li>· Search by name, venue, category, date, and price</li>
                <li>· Atomic seat availability &amp; locked booking pricing</li>
                <li>· Self-service pre-event cancellations</li>
              </ul>
            </div>
          </section>

          <section className="flex items-center rounded-[14px] bg-[#b6ced5] p-6 sm:p-[42px] lg:col-span-6">
            <div className="w-full rounded-[14px] bg-[#fffefc] p-7 sm:p-8">
              <p className="eyebrow-label">Member Access</p>
              <h1 className="font-display mt-2 text-[36px] leading-[1.2] tracking-[-0.01em] text-[#0f3e17]">
                Sign In
              </h1>
              <p className="mt-1 text-sm text-[#222222]/80">
                Access upcoming events and your ticket bookings.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mt-4 rounded-[14px] bg-[#e1f4df] px-4 py-3 text-sm text-[#0f3e17]"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
                    className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-4 py-2.5 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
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
                    className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-4 py-2.5 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-[14px] bg-[#0f3e17] px-5 py-3.5 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10] disabled:opacity-50"
                >
                  {submitting ? 'Signing in...' : 'Sign In'}
                </button>
              </form>

              <div className="mt-5 border-t border-[#efeeeb] pt-4">
                <p className="eyebrow-label">Quick Demo Credentials</p>
                <div className="mt-2.5 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('user@example.com');
                      setPassword('password123');
                    }}
                    className="rounded-[14px] bg-[#e1f4df] px-3 py-2 text-xs font-medium text-[#0f3e17] transition-colors hover:bg-[#cfe7d3]"
                  >
                    Demo User
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('admin@example.com');
                      setPassword('adminpass123');
                    }}
                    className="rounded-[14px] bg-[#cfe7d3] px-3 py-2 text-xs font-medium text-[#0f3e17] transition-colors hover:bg-[#b1dbb8]"
                  >
                    Demo Admin
                  </button>
                </div>
              </div>

              <p className="mt-5 text-center text-sm text-[#222222]/80">
                Need an account?{' '}
                <Link
                  to="/register"
                  className="font-medium text-[#0f3e17] underline"
                >
                  Create one
                </Link>
              </p>
            </div>
          </section>
        </div>
      </main>

      <footer className="border-t border-[#efeeeb] bg-[#fffefc]">
        <div className="mx-auto max-w-[1200px] px-5 py-6 text-xs text-[#222222]/70 sm:px-7">
          Event Ticket Booking System · Botanical Editorial Theme
        </div>
      </footer>
    </div>
  );
}
