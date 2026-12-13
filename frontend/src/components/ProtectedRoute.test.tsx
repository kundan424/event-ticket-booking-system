import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { AUTH_TOKEN_KEY, AUTH_USER_KEY } from '../api/client';
import { AuthProvider } from '../context/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

function renderProtected(requireAdmin = false) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={['/admin']}>
        <Routes>
          <Route path="/login" element={<div>Login View</div>} />
          <Route path="/" element={<div>Events Home</div>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin={requireAdmin}>
                <div>Admin Workspace</div>
              </ProtectedRoute>
            }
          />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('ProtectedRoute', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated visitors to /login', () => {
    renderProtected(true);
    expect(screen.getByText('Login View')).toBeInTheDocument();
  });

  it('redirects non-admin USER away from admin-only routes to /', () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'user-jwt');
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'u1',
        name: 'Regular User',
        email: 'user@example.com',
        role: 'USER',
      }),
    );

    renderProtected(true);
    expect(screen.getByText('Events Home')).toBeInTheDocument();
    expect(screen.queryByText('Admin Workspace')).not.toBeInTheDocument();
  });

  it('renders admin-only routes for ADMIN users', () => {
    localStorage.setItem(AUTH_TOKEN_KEY, 'admin-jwt');
    localStorage.setItem(
      AUTH_USER_KEY,
      JSON.stringify({
        id: 'a1',
        name: 'Admin User',
        email: 'admin@example.com',
        role: 'ADMIN',
      }),
    );

    renderProtected(true);
    expect(screen.getByText('Admin Workspace')).toBeInTheDocument();
  });
});
