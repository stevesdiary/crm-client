import { Box, Button, Card, Container, Stack, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { Link } from 'react-router-dom';

const FEATURES = [
  ['Know your customers', 'Profiles, full conversation history and lead scores you can explain, all in one place.'],
  ['Close more deals', 'A visual pipeline that shows where deals get stuck, plus quotes and orders from the same screen.'],
  ['Reach out with ease', 'Email templates, automated follow-ups, a focused call list and a scheduler.'],
  ['Grow with marketing', 'Campaigns and landing pages that turn visitors into leads, with clear results.'],
  ['Keep every promise', 'Support tickets with live service-level timers, a knowledge base and a customer help centre.'],
  ['Run the field team', 'Match jobs to the right technician by skill and availability, without double-booking.'],
];

export default function LandingPage() {
  const signedIn = !!localStorage.getItem('token');
  return (
    <Box sx={{ minHeight: '100vh', background: 'linear-gradient(160deg,#ecfdf5 0%,#f5f7f9 45%,#eef2ff 100%)' }}>
      <Container maxWidth="lg" sx={{ py: { xs: 6, md: 10 } }}>
        <Stack alignItems="center" textAlign="center" spacing={2.5} sx={{ mb: 8 }}>
          <Box sx={{ width: 56, height: 56, borderRadius: 3.5, bgcolor: 'primary.main', color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800, fontSize: 26 }}>C</Box>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 700, letterSpacing: '-0.02em', fontSize: { xs: '2rem', md: '3rem' } }}>One friendly home for sales, service and the field</Typography>
          <Typography color="text.secondary" sx={{ maxWidth: 620, fontSize: 18 }}>Everything your team needs to win customers and keep them happy, without the clutter.</Typography>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            {signedIn ? <Button component={Link} to="/dashboard" variant="contained" size="large">Go to your dashboard</Button> : <>
              <Button component={Link} to="/signup" variant="contained" size="large">Create your workspace</Button>
              <Button component={Link} to="/login" variant="outlined" size="large">Sign in</Button>
            </>}
          </Stack>
        </Stack>
        <Grid container spacing={2.5}>
          {FEATURES.map(([title, body]) => (
            <Grid item xs={12} sm={6} md={4} key={title}>
              <Card sx={{ p: 3, height: '100%' }}><Typography variant="h6" sx={{ mb: 0.75 }}>{title}</Typography><Typography color="text.secondary">{body}</Typography></Card>
            </Grid>
          ))}
        </Grid>
      </Container>
    </Box>
  );
}
