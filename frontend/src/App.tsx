import type { ReactNode } from 'react';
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
import { LoginPage } from './pages/LoginPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { RegisterPage } from './pages/RegisterPage';

/**
 * Shared botanical header, main canvas, and footer for authenticated pages.
 */
function AppLayout({ children }: { children: ReactNode }) {
  const { user, isAdmin, logout } = useAuth();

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
              className="flex items-center gap-2"
            >
              <NavLink to="/" end className={navLinkClass}>
                Events
              </NavLink>
              <NavLink to="/my-bookings" className={navLinkClass}>
                My Bookings
              </NavLink>
              {isAdmin && (
                <NavLink to="/admin" className={navLinkClass}>
                  Admin
                </NavLink>
              )}
            </nav>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-[#e1f4df] px-3.5 py-1.5 text-xs text-[#0f3e17]">
              {user?.name} ({user?.role})
            </span>
            <button
              type="button"
              onClick={logout}
              className="rounded-[14px] bg-[#0f3e17] px-4 py-2 text-sm font-normal text-[#fffefc] transition-colors hover:bg-[#0c2f10]"
            >
              Logout
            </button>
          </div>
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
              Events
            </Link>
            <Link to="/my-bookings" className="hover:underline">
              My Bookings
            </Link>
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
