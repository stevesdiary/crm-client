import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import LoginPage from './LoginPage';

vi.mock('../services/crm', () => ({
  authApi: { oauthConfig: async () => ({ google: { enabled: false, clientId: null }, microsoft: { enabled: false, clientId: null } }), login: vi.fn() },
}));

describe('LoginPage', () => {
  it('asks for workspace, email and password', () => {
    render(<MemoryRouter><LoginPage /></MemoryRouter>);
    expect(screen.getByLabelText(/Workspace/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in/i })).toBeDisabled(); // until the form is filled in
  });
});
