import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import SignupPage from './SignupPage';

describe('SignupPage', () => {
  it('collects what is needed to create a workspace', () => {
    render(<MemoryRouter><SignupPage /></MemoryRouter>);
    expect(screen.getByLabelText(/Company name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Workspace name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Work email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create workspace/i })).toBeDisabled();
  });
});
