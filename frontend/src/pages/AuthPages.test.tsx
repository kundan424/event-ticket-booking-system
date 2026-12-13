import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '../api/auth';
import { AuthProvider } from '../context/AuthContext';
import { LoginPage } from './LoginPage';
import { RegisterPage } from './RegisterPage';

vi.mock('../api/auth');

function renderWithRouter(initialPath: string) {
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={[initialPath]}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<div>Dashboard Home</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('LoginPage and RegisterPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('logs in user and navigates to dashboard on success', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.loginUser).mockResolvedValue({
      accessToken: 'jwt-123',
      user: {
        id: 'u1',
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'USER',
      },
    });

    renderWithRouter('/login');

    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() =>
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument(),
    );
    expect(authApi.loginUser).toHaveBeenCalledWith({
      email: 'jane@example.com',
      password: 'secret123',
    });
  });

  it('displays API error message when login fails', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.loginUser).mockRejectedValue({
      isAxiosError: true,
      response: { data: { message: 'Invalid email or password' } },
    });

    renderWithRouter('/login');

    await user.type(screen.getByLabelText(/email/i), 'jane@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpass');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(
      await screen.findByText('Invalid email or password'),
    ).toBeInTheDocument();
  });

  it('registers a new user and navigates to dashboard on success', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.registerUser).mockResolvedValue({
      accessToken: 'jwt-reg',
      user: {
        id: 'u2',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'USER',
      },
    });

    renderWithRouter('/register');

    await user.type(screen.getByLabelText(/name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() =>
      expect(screen.getByText('Dashboard Home')).toBeInTheDocument(),
    );
    expect(authApi.registerUser).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'secret123',
    });
  });

  it('shows validation error when registering with short password without calling API', async () => {
    const user = userEvent.setup();

    renderWithRouter('/register');

    await user.type(screen.getByLabelText(/name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), '123');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(
      await screen.findByText(/at least 6 characters/i),
    ).toBeInTheDocument();
    expect(authApi.registerUser).not.toHaveBeenCalled();
  });

  it('fills demo User and Admin credentials when clicking quick-fill buttons', async () => {
    const user = userEvent.setup();
    renderWithRouter('/login');

    await user.click(screen.getByRole('button', { name: /demo user/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue('user@example.com');
    expect(screen.getByLabelText(/password/i)).toHaveValue('password123');

    await user.click(screen.getByRole('button', { name: /demo admin/i }));
    expect(screen.getByLabelText(/email/i)).toHaveValue('admin@example.com');
    expect(screen.getByLabelText(/password/i)).toHaveValue('adminpass123');
  });
});
