import { Alert, Box, Button, Card, InputAdornment, Link, Stack, TextField, Typography } from '@mui/material';
import { useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { errorMessage } from '../lib/format';

const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40);

/** Creates a new workspace and its first admin. */
export default function SignupPage() {
  const navigate = useNavigate();
  const [company, setCompany] = useState('');
  const [workspace, setWorkspace] = useState('');
  const [touched, setTouched] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/auth/register-tenant', { tenantName: company.trim(), domain: workspace, name: name.trim(), email: email.trim(), password });
      localStorage.setItem('token', data.access_token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('workspace', workspace);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'We could not create your workspace.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ minHeight: '100vh', display: 'grid', placeItems: 'center', p: 2, background: 'linear-gradient(160deg,#ecfdf5 0%,#f5f7f9 45%,#eef2ff 100%)' }}>
      <Box sx={{ width: '100%', maxWidth: 460 }}>
        <Stack alignItems="center" spacing={1} sx={{ mb: 3 }}>
          <Typography variant="h5">Let's set up your workspace</Typography>
          <Typography color="text.secondary" align="center">It takes a minute. You'll be the admin and can invite your team afterwards.</Typography>
        </Stack>
        <Card sx={{ p: { xs: 2.5, sm: 3.5 } }}>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <form onSubmit={submit}>
            <Stack spacing={2}>
              <TextField label="Company name" required fullWidth value={company} onChange={(e) => { setCompany(e.target.value); if (!touched) setWorkspace(slug(e.target.value)); }} />
              <TextField label="Workspace name" required fullWidth value={workspace} onChange={(e) => { setTouched(true); setWorkspace(slug(e.target.value)); }} helperText="This is what your team types to sign in" InputProps={{ startAdornment: <InputAdornment position="start">@</InputAdornment> }} />
              <TextField label="Your name" required fullWidth value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              <TextField label="Work email" type="email" required fullWidth value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              <TextField label="Password" type="password" required fullWidth value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" helperText="At least 10 characters" error={password.length > 0 && password.length < 10} />
              <Button type="submit" variant="contained" size="large" disabled={busy || workspace.length < 3 || password.length < 10 || !company || !name || !email}>{busy ? 'Creating…' : 'Create workspace'}</Button>
            </Stack>
          </form>
        </Card>
        <Typography align="center" color="text.secondary" sx={{ mt: 2.5 }}>
          Already have a workspace? <Link component={RouterLink} to="/login" underline="hover">Sign in</Link>
        </Typography>
      </Box>
    </Box>
  );
}
