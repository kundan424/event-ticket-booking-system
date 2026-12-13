import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  BrowserRouter,
  Link,
  NavLink,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider, useAuth } from './context/AuthContext';
import { AdminPage } from './pages/AdminPage';
import { EventsPage } from './pages/EventsPage';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';

interface AppLayoutProps {
  children: ReactNode;
  fullWidth?: boolean;
}

/**
 * Sticky top navigation bar with centered navigation links, main workspace
 * canvas, and hairline footer with a round SVG profile menu revealing Logout.
 */
function AppLayout({ children, fullWidth = false }: AppLayoutProps) {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) {
      return;
    }
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [profileOpen]);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center rounded-full px-3 py-1.5 text-[14px] font-medium transition-colors ${
      isActive
        ? 'text-[#262626]'
        : 'text-[#616161] hover:bg-[#f9f9f9] hover:text-[#262626]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#ffffff] text-[#262626]">
      <header className="sticky top-0 z-30 border-b border-[#e5e7eb] bg-[#ffffff]/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-[64px] max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-[15px] font-medium tracking-[-0.01em] text-[#262626]"
          >
            <span
              aria-hidden="true"
              className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#ff4d00]/12 text-[#ff4d00]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3.5 w-3.5"
              >
                <path d="M4 9V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3a3 3 0 0 0 0 6v3a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-3a3 3 0 0 0 0-6Z" />
              </svg>
            </span>
            <span>Event Ticket Booking</span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className="flex flex-wrap items-center gap-2 sm:gap-4"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/events" className={navLinkClass}>
              Events
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/my-bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>

          {isAuthenticated ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="User profile"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((open) => !open)}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e5e7eb] bg-[#f9f9f9] text-[#262626] transition-colors hover:border-[#ff4d00]/40 hover:bg-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-5 w-5"
                  aria-hidden="true"
                >
                  <path d="M20 21a8 8 0 0 0-16 0" />
                  <circle cx="12" cy="8" r="4" />
                </svg>
              </button>

              {profileOpen && (
                <div className="absolute right-0 z-40 mt-2 w-64 rounded-[16px] border border-[#e5e7eb] bg-[#ffffff] p-4 shadow-[var(--shadow-xl-2)]">
                  <div className="border-b border-[#e5e7eb] pb-3">
                    <p className="text-[14px] font-medium text-[#262626]">
                      {user?.name}
                    </p>
                    <p className="mt-0.5 font-mono text-[12px] text-[#727272]">
                      {user?.email}
                    </p>
                    <span className="mt-2.5 inline-flex items-center gap-1.5 rounded-full border border-[#e5e7eb] bg-[#f9f9f9] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#262626]">
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-[#ff4d00]"
                      />
                      {user?.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="mt-3 w-full rounded-full bg-[#ff4d00] px-4 py-2 text-[14px] font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500]"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-3 text-[14px]">
              <Link
                to="/login"
                className="rounded-full border border-[#e5e7eb] bg-[#ffffff] px-4 py-1.5 font-medium text-[#262626] transition-colors hover:bg-[#f9f9f9]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-full bg-[#ff4d00] px-[18px] py-1.5 font-medium tracking-[0.01em] text-[#ffffff] shadow-[var(--shadow-ember)] transition-colors hover:bg-[#e64500]"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      </header>

      <main
        className={
          fullWidth
            ? 'w-full flex-1'
            : 'mx-auto w-full max-w-[1200px] flex-1 px-6 py-10 sm:py-14'
        }
      >
        {children}
      </main>

      <footer className="border-t border-[#e5e7eb] bg-[#f9f9f9]">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-4 px-6 py-10 text-[14px] text-[#262626] sm:flex-row sm:items-center">
          <div>
            <p className="inline-flex items-center gap-2 text-[15px] font-medium text-[#262626]">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#ff4d00]"
              />
              Event Ticket Booking
            </p>
            <p className="mt-1 font-mono text-[12px] text-[#727272]">
              Real-time seat inventory · instant ticket confirmation · flexible
              cancellation
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-[13px] font-medium text-[#616161]">
            <Link to="/" className="transition-colors hover:text-[#262626]">
              Home
            </Link>
            <Link
              to="/events"
              className="transition-colors hover:text-[#262626]"
            >
              Events
            </Link>
            {isAuthenticated && (
              <Link
                to="/my-bookings"
                className="transition-colors hover:text-[#262626]"
              >
                My Bookings
              </Link>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                className="transition-colors hover:text-[#262626]"
              >
                Admin Panel
              </Link>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}

/**
 * Route definitions separated from BrowserRouter so tests can supply MemoryRouter.
 */
export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route
        path="/"
        element={
          <AppLayout fullWidth>
            <LandingPage />
          </AppLayout>
        }
      />
      <Route
        path="/events"
        element={
          <ProtectedRoute>
            <AppLayout>
              <EventsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-bookings"
        element={
          <ProtectedRoute>
            <AppLayout>
              <MyBookingsPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <AppLayout>
              <AdminPage />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
