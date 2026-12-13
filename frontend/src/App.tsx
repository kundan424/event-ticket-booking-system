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

/**
 * Shared botanical header, main canvas, and footer with round SVG profile menu.
 */
function AppLayout({ children }: { children: ReactNode }) {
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
    `rounded-[7px] px-3 py-1.5 text-sm transition-colors ${
      isActive
        ? 'bg-[#e1f4df] text-[#0f3e17] font-medium'
        : 'text-[#222222] hover:bg-[#e1f4df]/60 hover:text-[#0f3e17]'
    }`;

  return (
    <div className="flex min-h-screen flex-col bg-[#fffefc] text-[#222222]">
      <header className="border-b border-[#efeeeb] bg-[#fffefc]">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-7">
          <div className="flex flex-wrap items-center gap-6">
            <Link
              to="/"
              className="font-display text-[23px] leading-none tracking-[-0.01em] text-[#0f3e17]"
            >
              Event Ticket Booking
            </Link>
            <nav
              aria-label="Primary navigation"
              className="flex flex-wrap items-center gap-2"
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
          </div>

          {isAuthenticated ? (
            <div ref={menuRef} className="relative">
              <button
                type="button"
                aria-label="User profile"
                aria-expanded={profileOpen}
                onClick={() => setProfileOpen((open) => !open)}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-[#e1f4df] text-[#0f3e17] transition-colors hover:bg-[#cfe7d3]"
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
                <div className="absolute right-0 z-40 mt-2 w-60 rounded-[14px] border border-[#efeeeb] bg-[#fffefc] p-4">
                  <div className="border-b border-[#efeeeb] pb-3">
                    <p className="text-sm font-medium text-[#0f3e17]">
                      {user?.name}
                    </p>
                    <p className="text-xs text-[#222222]/75">{user?.email}</p>
                    <span className="mt-2 inline-block rounded-full bg-[#e1f4df] px-2.5 py-0.5 text-[11px] font-medium text-[#0f3e17]">
                      {user?.role}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                    }}
                    className="mt-3 w-full rounded-[14px] bg-[#0f3e17] px-4 py-2 text-sm text-[#fffefc] transition-colors hover:bg-[#0c2f10]"
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2.5 text-sm">
              <Link
                to="/login"
                className="rounded-[14px] bg-[#e1f4df] px-4 py-2 text-[#0f3e17] transition-colors hover:bg-[#cfe7d3]"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="rounded-[14px] bg-[#0f3e17] px-4 py-2 text-[#fffefc] transition-colors hover:bg-[#0c2f10]"
              >
                Create Account
              </Link>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1200px] flex-1 px-5 py-9 sm:px-7 sm:py-12">
        {children}
      </main>

      <footer className="border-t border-[#efeeeb] bg-[#fffefc]">
        <div className="mx-auto flex max-w-[1200px] flex-col justify-between gap-4 px-5 py-10 text-sm text-[#222222] sm:flex-row sm:items-center sm:px-7">
          <div>
            <p className="font-display text-lg text-[#0f3e17]">
              Event Ticket Booking
            </p>
            <p className="mt-1 text-xs text-[#222222]/70">
              Live seat availability, instant ticket confirmation, and flexible
              booking management.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-[#0f3e17]">
            <Link to="/" className="hover:underline">
              Home
            </Link>
            <Link to="/events" className="hover:underline">
              Events
            </Link>
            {isAuthenticated && (
              <Link to="/my-bookings" className="hover:underline">
                My Bookings
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className="hover:underline">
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
          <AppLayout>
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
