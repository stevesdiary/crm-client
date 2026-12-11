import { Alert, Box, Button, Card, Chip, Container, Dialog, DialogActions, DialogContent, DialogTitle, InputAdornment, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link as RouterLink, useParams, useSearchParams } from 'react-router-dom';
import { SearchOutlined } from '@ant-design/icons';
import { StatusChip } from '../components/ui';
import { publicApi } from '../services/crm';
import { dateTime, errorMessage } from '../lib/format';

function ArticleDialog({ domain, slug, onClose }: { domain: string; slug: string | null; onClose: () => void }) {
  const [thanks, setThanks] = useState(false);
  const q = useQuery({ queryKey: ['portal-article', domain, slug], queryFn: () => publicApi.article(domain, slug!), enabled: !!slug });
  return (
    <Dialog open={!!slug} onClose={() => { setThanks(false); onClose(); }} fullWidth maxWidth="sm">
      <DialogTitle>{q.data?.title}</DialogTitle>
      <DialogContent>
        {/* Rendered as plain text on purpose: article bodies are never interpreted as HTML */}
        <Typography sx={{ whiteSpace: 'pre-wrap' }}>{q.data?.body}</Typography>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mt: 3 }}>
          <Typography color="text.secondary">Was this helpful?</Typography>
          {thanks ? <Chip color="success" label="Thanks for letting us know!" /> : <Button size="small" variant="outlined" onClick={async () => { await publicApi.helpful(domain, slug!); setThanks(true); }}>Yes</Button>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}><Button onClick={() => { setThanks(false); onClose(); }}>Close</Button></DialogActions>
    </Dialog>
  );
}

function Contact({ domain, onCreated }: { domain: string; onCreated: (ref: string) => void }) {
  const [f, setF] = useState({ name: '', email: '', subject: '', description: '', website: '' });
  const [ref, setRef] = useState<string | null | undefined>();
  const [error, setError] = useState('');
  const send = useMutation({ mutationFn: () => publicApi.submitTicket(domain, { ...f, name: f.name || undefined, website: f.website || undefined }), onSuccess: (r) => setRef(r.reference ?? ''), onError: (e) => setError(errorMessage(e)) });
  if (ref !== undefined) {
    return (
      <Card sx={{ p: 3 }}>
        <Typography variant="h6">Thank you, we've got your request</Typography>
        <Typography color="text.secondary" sx={{ my: 1 }}>Keep this reference to check on progress or reply any time:</Typography>
        {ref && <><Box sx={{ p: 1.5, bgcolor: '#f5f7f9', borderRadius: 2, fontFamily: 'monospace', wordBreak: 'break-all' }}>{ref}</Box><Button sx={{ mt: 2 }} variant="contained" onClick={() => onCreated(ref)}>Track this request</Button></>}
      </Card>
    );
  }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 0.5 }}>Can't find what you need?</Typography>
      <Typography color="text.secondary" sx={{ mb: 2 }}>Tell us what's going on and a real person will get back to you.</Typography>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      <form onSubmit={(e) => { e.preventDefault(); setError(''); send.mutate(); }}>
        <Stack spacing={2}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><TextField label="Your name" fullWidth value={f.name} onChange={set('name')} /><TextField label="Email" type="email" required fullWidth value={f.email} onChange={set('email')} /></Stack>
          <TextField label="Subject" required fullWidth value={f.subject} onChange={set('subject')} />
          <TextField label="How can we help?" required multiline minRows={4} fullWidth value={f.description} onChange={set('description')} />
          {/* honeypot: hidden from people, bots fill it in */}
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" value={f.website} onChange={set('website')} style={{ position: 'absolute', left: -9999, width: 1, height: 1, opacity: 0 }} />
          <Button type="submit" variant="contained" size="large" disabled={send.isPending}>{send.isPending ? 'Sending…' : 'Send request'}</Button>
        </Stack>
      </form>
    </Card>
  );
}

function Track({ initial }: { initial: string }) {
  const [token, setToken] = useState(initial); const [active, setActive] = useState(initial); const [reply, setReply] = useState(''); const [error, setError] = useState('');
  const t = useQuery({ queryKey: ['portal-ticket', active], queryFn: () => publicApi.viewTicket(active), enabled: /^[a-f0-9]{64}$/.test(active), retry: false });
  const send = useMutation({ mutationFn: () => publicApi.reply(active, reply), onSuccess: () => { setReply(''); t.refetch(); }, onError: (e) => setError(errorMessage(e)) });
  return (
    <Card sx={{ p: 3 }}>
      <Typography variant="h6" sx={{ mb: 1.5 }}>Check on your request</Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}><TextField label="Your reference" fullWidth value={token} onChange={(e) => setToken(e.target.value.trim())} /><Button variant="contained" onClick={() => setActive(token)}>Look up</Button></Stack>
      {t.isError && <Alert severity="warning" sx={{ mt: 2 }}>We couldn't find a request with that reference. Please check it and try again.</Alert>}
      {t.data && (
        <Box sx={{ mt: 2.5 }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6">{t.data.subject}</Typography><StatusChip value={t.data.status} size="medium" /></Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Opened {dateTime(t.data.createdAt)}</Typography>
          <Stack spacing={1.25}>{t.data.comments.map((c: any, i: number) => <Box key={i} sx={{ p: 1.5, borderRadius: 2, bgcolor: c.authorType === 'customer' ? '#e6f4f2' : '#f5f7f9', ml: c.authorType === 'customer' ? 4 : 0, mr: c.authorType === 'customer' ? 0 : 4 }}><Typography variant="caption" color="text.secondary">{c.authorType === 'customer' ? 'You' : 'Support team'} · {dateTime(c.createdAt)}</Typography><Typography sx={{ whiteSpace: 'pre-wrap' }}>{c.body}</Typography></Box>)}</Stack>
          {t.data.status !== 'closed' && <Box sx={{ mt: 2 }}>{error && <Alert severity="error" sx={{ mb: 1 }}>{error}</Alert>}<TextField multiline minRows={3} fullWidth placeholder="Add a reply" value={reply} onChange={(e) => setReply(e.target.value)} /><Button sx={{ mt: 1 }} variant="contained" disabled={!reply.trim() || send.isPending} onClick={() => send.mutate()}>Send reply</Button></Box>}
        </Box>
      )}
    </Card>
  );
}

/** Public help centre: no sign-in, no internal data. */
export default function PortalPage() {
  const { domain = '' } = useParams();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(params.get('ref') ? 2 : 0);
  const [ref, setRef] = useState(params.get('ref') ?? '');
  const [search, setSearch] = useState(''); const [open, setOpen] = useState<string | null>(null);
  const articles = useQuery({ queryKey: ['portal-articles', domain, search], queryFn: () => publicApi.articles(domain, search || undefined), retry: false });
  return (
    <Box sx={{ minHeight: '100vh', bgcolor: '#f5f7f9' }}>
      <Box sx={{ background: 'linear-gradient(135deg,#0f766e,#115e59)', color: '#fff', py: { xs: 5, md: 8 }, px: 2 }}>
        <Container maxWidth="md">
          <Typography variant="h4" sx={{ color: '#fff' }}>{articles.data?.company ? `${articles.data.company} Help Centre` : 'Help Centre'}</Typography>
          <Typography sx={{ opacity: 0.9, mt: 0.5, mb: 3 }}>How can we help today?</Typography>
          <TextField fullWidth placeholder="Search for answers" value={search} onChange={(e) => { setSearch(e.target.value); setTab(0); }} sx={{ bgcolor: '#fff', borderRadius: 2, '& fieldset': { border: 0 } }} InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlined /></InputAdornment> }} />
        </Container>
      </Box>
      <Container maxWidth="md" sx={{ py: 3 }}>
        {articles.isError ? <Alert severity="warning">We couldn't find this help centre. Please check the link you were given.</Alert> : (
          <>
            <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}><Tab label="Answers" /><Tab label="Contact us" /><Tab label="Track a request" /></Tabs>
            {tab === 0 && (articles.data?.articles.length ? <Stack spacing={1.25}>{articles.data.articles.map((a: any) => <Card key={a.slug} onClick={() => setOpen(a.slug)} sx={{ p: 2, cursor: 'pointer', '&:hover': { borderColor: 'primary.main' } }}><Stack direction="row" justifyContent="space-between"><Typography fontWeight={650}>{a.title}</Typography>{a.category && <Chip size="small" label={a.category} variant="outlined" />}</Stack><Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{a.excerpt}</Typography></Card>)}</Stack> : <Card sx={{ p: 4, textAlign: 'center' }}><Typography>{search ? 'No answers match that search.' : 'There are no articles yet.'}</Typography><Button sx={{ mt: 1 }} onClick={() => setTab(1)}>Contact us instead</Button></Card>)}
            {tab === 1 && <Contact domain={domain} onCreated={(r) => { setRef(r); setTab(2); }} />}
            {tab === 2 && <Track initial={ref} key={ref} />}
          </>
        )}
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 4 }}>Are you on the team? <RouterLink to="/login">Sign in</RouterLink></Typography>
      </Container>
      <ArticleDialog domain={domain} slug={open} onClose={() => setOpen(null)} />
    </Box>
  );
}
