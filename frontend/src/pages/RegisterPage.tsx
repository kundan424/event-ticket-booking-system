import { useState, type SubmitEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { extractErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';

/**
 * Botanical-themed registration page creating a USER account and logging in.
 */
export function RegisterPage() {
  const navigate = useNavigate();
  const { isAuthenticated, register } = useAuth();

  const [name, setName] = useState('');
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

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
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
            to="/login"
            className="rounded-full bg-[#e1f4df] px-4 py-1.5 text-xs font-medium text-[#0f3e17] transition-colors hover:bg-[#cfe7d3]"
          >
            Sign In
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1200px] flex-1 items-center px-5 py-10 sm:px-7">
        <div className="grid w-full grid-cols-1 gap-5 lg:grid-cols-12">
          <section className="flex flex-col justify-between rounded-[14px] bg-[#b1dbb8] p-7 sm:p-[42px] lg:col-span-6">
            <div className="space-y-4">
              <span className="eyebrow-label inline-block rounded-full bg-[#fffefc] px-3.5 py-1.5">
                New Member
              </span>
              <h2 className="font-display text-[40px] leading-[1.15] tracking-[-0.02em] text-[#0f3e17] sm:text-[52px]">
                Every seat, transparently tracked.
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-[#222222]">
                Create your account in seconds to explore upcoming events,
                calculate ticket totals upfront, and manage every booking in
                one place.
              </p>
            </div>

            <div className="mt-8 rounded-[14px] bg-[#e1f4df] p-5 text-sm text-[#0f3e17]">
              <p className="eyebrow-label">Member Benefits</p>
              <p className="mt-2 text-sm font-light text-[#222222]">
                Instant booking confirmations, locked ticket pricing at checkout,
                and one-click pre-event cancellations.
              </p>
            </div>
          </section>

          <section className="flex items-center rounded-[14px] bg-[#b6ced5] p-6 sm:p-[42px] lg:col-span-6">
            <div className="w-full rounded-[14px] bg-[#fffefc] p-7 sm:p-8">
              <p className="eyebrow-label">Get Started</p>
              <h1 className="font-display mt-2 text-[36px] leading-[1.2] tracking-[-0.01em] text-[#0f3e17]">
                Create Account
              </h1>
              <p className="mt-1 text-sm text-[#222222]/80">
                Sign up to browse events and reserve seats.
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
                    htmlFor="register-name"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
                  >
                    Name
                  </label>
                  <input
                    id="register-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe"
                    className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-4 py-2.5 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="register-email"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
                  >
                    Email
                  </label>
                  <input
                    id="register-email"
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
                    htmlFor="register-password"
                    className="block text-xs font-semibold uppercase tracking-[0.06em] text-[#0f3e17]"
                  >
                    Password
                  </label>
                  <input
                    id="register-password"
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="mt-1.5 w-full rounded-[14px] border border-[#efeeeb] bg-[#fffefc] px-4 py-2.5 text-sm text-[#222222] focus:border-[#0f3e17] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-[14px] bg-[#0f3e17] px-5 py-3.5 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10] disabled:opacity-50"
                >
                  {submitting ? 'Creating account...' : 'Create Account'}
                </button>
              </form>

              <p className="mt-5 text-center text-sm text-[#222222]/80">
                Already have an account?{' '}
                <Link
                  to="/login"
                  className="font-medium text-[#0f3e17] underline"
                >
                  Sign in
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
