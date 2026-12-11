import { Alert, Box, Button, Card, Chip, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiOutlined, BankOutlined, CloudServerOutlined, MailOutlined, MessageOutlined, SafetyOutlined } from '@ant-design/icons';
import { PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { errorMessage } from '../lib/format';

const CATEGORY: Record<string, { label: string; icon: JSX.Element }> = {
  chat: { label: 'Team chat', icon: <MessageOutlined /> }, email: { label: 'Email & calendar', icon: <MailOutlined /> },
  accounting: { label: 'Accounting', icon: <BankOutlined /> }, erp: { label: 'ERP', icon: <CloudServerOutlined /> },
};

function ConnectDialog({ provider, onClose }: { provider: any | null; onClose: () => void }) {
  const toast = useToast(); const qc = useQueryClient();
  const [values, setValues] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const connect = useMutation({
    mutationFn: () => crm.connectIntegration({ provider: provider.provider, credentials: values }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['integrations'] }); toast(`${provider.label} connected`); setValues({}); onClose(); },
    onError: (e) => setError(errorMessage(e)),
  });
  return (
    <Dialog open={!!provider} onClose={onClose} fullWidth maxWidth="xs">
      <form onSubmit={(e) => { e.preventDefault(); setError(''); connect.mutate(); }}>
        <DialogTitle>Connect {provider?.label}</DialogTitle>
        <DialogContent>
          <Alert severity="info" icon={<SafetyOutlined />} sx={{ mb: 2 }}>Credentials are encrypted before they are stored and are never shown again.</Alert>
          {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
          <Stack spacing={2}>
            {provider?.fields.map((f: any) => <TextField key={f.key} required fullWidth label={f.label} type={f.secret ? 'password' : 'text'} autoComplete="off" value={values[f.key] ?? ''} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} />)}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button type="submit" variant="contained" disabled={connect.isPending}>{connect.isPending ? 'Connecting…' : 'Connect'}</Button></DialogActions>
      </form>
    </Dialog>
  );
}

export default function IntegrationsPage() {
  const { can } = usePermissions();
  const toast = useToast(); const qc = useQueryClient();
  const [connecting, setConnecting] = useState<any>(null);
  const catalog = useQuery({ queryKey: ['integration-catalog'], queryFn: crm.integrationCatalog });
  const connected = useQuery({ queryKey: ['integrations'], queryFn: crm.integrations });
  const test = useMutation({ mutationFn: crm.testIntegration, onSuccess: (r) => { toast(r.message, r.success ? 'success' : 'info'); qc.invalidateQueries({ queryKey: ['integrations'] }); } });
  const remove = useMutation({ mutationFn: crm.removeIntegration, onSuccess: () => { qc.invalidateQueries({ queryKey: ['integrations'] }); toast('Disconnected'); } });
  const byProvider = new Map((connected.data ?? []).map((i) => [i.provider, i]));
  const groups = Object.keys(CATEGORY).map((k) => ({ key: k, items: (catalog.data ?? []).filter((p) => p.category === k) })).filter((g) => g.items.length);

  return (
    <>
      <PageHeader title="Integrations" subtitle="Connect the tools your team already uses. Connections are private to your workspace." />
      {groups.map((g) => (
        <Box key={g.key} sx={{ mb: 3.5 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}><Box sx={{ color: 'primary.main' }}>{CATEGORY[g.key].icon}</Box><Typography variant="h6">{CATEGORY[g.key].label}</Typography></Stack>
          <Grid container spacing={2}>
            {g.items.map((p) => {
              const conn = byProvider.get(p.provider);
              return (
                <Grid item xs={12} sm={6} lg={4} key={p.provider}>
                  <Card sx={{ p: 2.25, height: '100%', display: 'flex', flexDirection: 'column' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="flex-start"><Typography variant="subtitle1">{p.label}</Typography>{conn ? <StatusChip value={conn.status} /> : !p.live && <Chip size="small" variant="outlined" label="Coming soon" />}</Stack>
                    <Typography variant="body2" color="text.secondary" sx={{ flex: 1, my: 1 }}>{p.help}</Typography>
                    {conn?.lastError && <Alert severity="warning" sx={{ mb: 1 }}>{conn.lastError}</Alert>}
                    {can('integrations:write') && (
                      <Stack direction="row" spacing={1}>
                        {conn ? <>
                          {p.live && <Button size="small" variant="outlined" onClick={() => test.mutate(conn.id)} disabled={test.isPending}>Send test</Button>}
                          <Button size="small" onClick={() => setConnecting(p)}>Update</Button>
                          <Button size="small" color="error" onClick={() => remove.mutate(conn.id)}>Disconnect</Button>
                        </> : <Button size="small" variant="contained" startIcon={<ApiOutlined />} onClick={() => setConnecting(p)}>Connect</Button>}
                      </Stack>
                    )}
                  </Card>
                </Grid>
              );
            })}
          </Grid>
        </Box>
      ))}
      <Alert severity="info">Slack and Microsoft Teams alerts are live today: you'll be notified about accepted quotes and urgent tickets. Credentials for the other tools can be stored now; their sync arrives next.</Alert>
      <ConnectDialog provider={connecting} onClose={() => setConnecting(null)} />
    </>
  );
}
