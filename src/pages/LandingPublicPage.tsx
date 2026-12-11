import { Alert, Box, Button, Card, Container, Stack, TextField, Typography } from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { publicApi } from '../services/crm';
import { errorMessage } from '../lib/format';

/** Public landing page. The tracking token in ?r= (from a campaign email) attributes the sign-up to that campaign. */
export default function LandingPublicPage() {
  const { domain = '', slug = '' } = useParams();
  const [params] = useSearchParams();
  const r = params.get('r') ?? undefined;
  const page = useQuery({ queryKey: ['landing', domain, slug, r], queryFn: () => publicApi.landing(domain, slug, r), retry: false });
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', phone: '', company: '', website: '' });
  const [done, setDone] = useState(false); const [error, setError] = useState('');
  const submit = useMutation({ mutationFn: () => publicApi.submitLanding(domain, slug, { ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), ...(r ? { r } : {}) }), onSuccess: () => setDone(true), onError: (e) => setError(errorMessage(e)) });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  if (page.isError) return <Container maxWidth="sm" sx={{ py: 10 }}><Alert severity="info">This page isn't available right now.</Alert></Container>;
  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(160deg,#ecfdf5,#f5f7f9 50%,#eef2ff)', py: { xs: 4, md: 8 }, px: 2 }}>
      <Container maxWidth="md">
        <Box sx={{ display: 'grid', gap: 4, gridTemplateColumns: { md: '1.1fr 1fr' }, alignItems: 'center' }}>
          <Box>
            {page.data?.company && <Typography variant="overline" color="primary">{page.data.company}</Typography>}
            <Typography variant="h3" component="h1" sx={{ fontWeight: 700, letterSpacing: '-0.02em', fontSize: { xs: '2rem', md: '2.6rem' }, mb: 2 }}>{page.data?.headline}</Typography>
            <Typography sx={{ whiteSpace: 'pre-wrap', fontSize: 18 }} color="text.secondary">{page.data?.body}</Typography>
          </Box>
          <Card sx={{ p: 3, boxShadow: '0 12px 32px rgba(15,118,110,.1)' }}>
            {done ? <Box sx={{ textAlign: 'center', py: 3 }}><Typography variant="h5" sx={{ mb: 1 }}>Thank you!</Typography><Typography color="text.secondary">We've got your details and will be in touch soon.</Typography></Box> : (
              <form onSubmit={(e) => { e.preventDefault(); setError(''); submit.mutate(); }}>
                <Stack spacing={2}>
                  {error && <Alert severity="error">{error}</Alert>}
                  <Stack direction="row" spacing={1.5}><TextField label="First name" required fullWidth value={f.firstName} onChange={set('firstName')} /><TextField label="Last name" required fullWidth value={f.lastName} onChange={set('lastName')} /></Stack>
                  <TextField label="Email" type="email" required fullWidth value={f.email} onChange={set('email')} />
                  <TextField label="Phone (optional)" fullWidth value={f.phone} onChange={set('phone')} />
                  <TextField label="Company (optional)" fullWidth value={f.company} onChange={set('company')} />
                  <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
                  <Button type="submit" variant="contained" size="large" disabled={submit.isPending}>{submit.isPending ? 'Sending…' : page.data?.ctaLabel ?? 'Submit'}</Button>
                  <Typography variant="caption" color="text.secondary">We'll only use your details to respond to you.</Typography>
                </Stack>
              </form>
            )}
          </Card>
        </Box>
      </Container>
    </Box>
  );
}
