import { Alert, Box, Button, Card, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import SocialSignIn from '../components/SocialSignIn';
import { authApi } from '../services/crm';
import { errorMessage } from '../lib/format';

/** Warm, uncluttered sign-in: workspace + email + password, or Google / Microsoft. */
export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/dashboard';
  const [workspace, setWorkspace] = useState(() => localStorage.getItem('workspace') ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const complete = (token: string, user: any) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    localStorage.setItem('workspace', workspace.trim().toLowerCase());
    navigate(from, { replace: true });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const res = await authApi.login(email.trim(), password, workspace.trim().toLowerCase());
      complete(res.access_token, res.user);
    } catch (err: any) {
      setError(err?.response?.status === 401 ? 'That email, password or workspace did not match. Please check and try again.' : errorMessage(err, 'We could not sign you in right now.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, background: 'linear-gradient(160deg,#ecfdf5 0%,#f5f7f9 45%,#eef2ff 100%)' }}>
      <Box sx={{ width: '100%', maxWidth: 420 }}>
        <Stack alignItems="center" spacing={1} sx={{ mb: 3 }}>
          <Box sx={{ width: 48, height: 48, borderRadius: 3, bgcolor: 'primary.main', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 22 }}>C</Box>
          <Typography variant="h5">Welcome back</Typography>
          <Typography color="text.secondary">Sign in to your CRM workspace</Typography>
        </Stack>
        <Card sx={{ p: { xs: 2.5, sm: 3.5 }, boxShadow: '0 10px 30px rgba(15,118,110,.08)' }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <form onSubmit={submit} noValidate>
            <Stack spacing={2}>
              <TextField label="Workspace" required fullWidth value={workspace} onChange={(e) => setWorkspace(e.target.value)} autoComplete="organization" helperText="The short name of your company, for example acme" InputProps={{ startAdornment: <InputAdornment position="start">@</InputAdornment> }} />
              <TextField label="Email" type="email" required fullWidth value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
              <TextField label="Password" type="password" required fullWidth value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
              <Button type="submit" variant="contained" size="large" disabled={busy || !workspace || !email || !password}>{busy ? 'Signing in…' : 'Sign in'}</Button>
            </Stack>
          </form>
          <SocialSignIn workspace={workspace} onSuccess={(r) => complete(r.access_token, r.user)} />
        </Card>
        <Typography align="center" color="text.secondary" sx={{ mt: 2.5 }}>
          New here? <Link component={RouterLink} to="/signup" underline="hover">Create your workspace</Link>
        </Typography>
      </Box>
    </Box>
  );
}
