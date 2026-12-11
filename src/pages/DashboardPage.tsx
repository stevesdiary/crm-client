import { Box, Button, Card, Chip, LinearProgress, Stack, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useQuery } from '@tanstack/react-query';
import { Link as RouterLink } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CustomerServiceOutlined, DollarOutlined, FunnelPlotOutlined, MessageOutlined, ToolOutlined, TrophyOutlined } from '@ant-design/icons';
import { PageHeader, StatCard } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { compactMoney, money } from '../lib/format';

const greeting = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; };

export default function DashboardPage() {
  const { can } = usePermissions();
  const user = (() => { try { return JSON.parse(localStorage.getItem('user') ?? 'null'); } catch { return null; } })();
  const first = String(user?.name ?? user?.fullName ?? '').split(' ')[0];

  const forecast = useQuery({ queryKey: ['forecast'], queryFn: () => crm.forecast(6), enabled: can('pipeline:read') });
  const bottle = useQuery({ queryKey: ['bottlenecks'], queryFn: crm.bottlenecks, enabled: can('pipeline:read') });
  const sla = useQuery({ queryKey: ['sla-summary'], queryFn: crm.slaSummary, enabled: can('tickets:read') });
  const orders = useQuery({ queryKey: ['work-orders-open'], queryFn: () => crm.workOrders({ status: 'scheduled' }), enabled: can('field_service:read') });
  const stats = useQuery({ queryKey: ['interaction-stats'], queryFn: () => crm.interactionStats(30), enabled: can('interactions:read') });

  const totals = forecast.data?.totals;
  const interactions = stats.data ? Object.values<any>(stats.data.channels).reduce((a, c) => a + c.total, 0) : 0;
  const slaTotal = sla.data ? sla.data.ok + sla.data.at_risk + sla.data.breached : 0;
  const stuck = bottle.data?.stages?.find((s: any) => s.stage === bottle.data.bottleneckStage);

  return (
    <>
      <PageHeader title={`${greeting()}${first ? `, ${first}` : ''}`} subtitle="Here is where things stand across sales, service and the field today."
        actions={<>
          {can('contacts:write') && <Button component={RouterLink} to="/contacts" variant="outlined">Add a contact</Button>}
          {can('pipeline:write') && <Button component={RouterLink} to="/pipeline" variant="contained">Open pipeline</Button>}
        </>} />

      <Grid container spacing={2} sx={{ mb: 3 }}>
        {can('pipeline:read') && <>
          <Grid item xs={6} md={4} lg={2}><StatCard label="Open pipeline" value={compactMoney(totals?.pipeline)} icon={<FunnelPlotOutlined />} loading={forecast.isLoading} hint="next 6 months" /></Grid>
          <Grid item xs={6} md={4} lg={2}><StatCard label="Weighted forecast" value={compactMoney(totals?.weighted)} icon={<DollarOutlined />} loading={forecast.isLoading} hint="by win probability" /></Grid>
          <Grid item xs={6} md={4} lg={2}><StatCard label="Won" value={compactMoney(totals?.won)} icon={<TrophyOutlined />} tone="good" loading={forecast.isLoading} /></Grid>
        </>}
        {can('tickets:read') && <Grid item xs={6} md={4} lg={2}><StatCard label="Open tickets" value={sla.data?.openTickets ?? 0} icon={<CustomerServiceOutlined />} tone={sla.data?.breached ? 'bad' : 'default'} loading={sla.isLoading} hint={sla.data?.breached ? `${sla.data.breached} past SLA` : 'all within SLA'} /></Grid>}
        {can('field_service:read') && <Grid item xs={6} md={4} lg={2}><StatCard label="Scheduled jobs" value={orders.data?.length ?? 0} icon={<ToolOutlined />} loading={orders.isLoading} hint="work orders booked" /></Grid>}
        {can('interactions:read') && <Grid item xs={6} md={4} lg={2}><StatCard label="Conversations" value={interactions} icon={<MessageOutlined />} loading={stats.isLoading} hint="last 30 days, all channels" /></Grid>}
      </Grid>

      <Grid container spacing={2}>
        {can('pipeline:read') && (
          <Grid item xs={12} lg={8}>
            <Card sx={{ p: 2.5, height: '100%' }}>
              <Typography variant="h6">Revenue forecast</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Deals by expected close month. The lighter bar is what we expect to win, based on each stage's probability.</Typography>
              <Box sx={{ height: 280 }}>
                <ResponsiveContainer>
                  <BarChart data={forecast.data?.months ?? []} margin={{ left: -10, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7eb" />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} />
                    <YAxis tickFormatter={(v) => compactMoney(v)} tickLine={false} axisLine={false} width={64} />
                    <Tooltip formatter={(v) => money(v)} />
                    <Legend />
                    <Bar dataKey="pipeline" name="Pipeline" fill="#99d5cf" radius={[6, 6, 0, 0]} />
                    <Bar dataKey="weighted" name="Expected" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Box>
            </Card>
          </Grid>
        )}
        <Grid item xs={12} lg={4}>
          <Stack spacing={2}>
            {can('pipeline:read') && (
              <Card sx={{ p: 2.5 }}>
                <Typography variant="h6">Pipeline health</Typography>
                {stuck ? (
                  <>
                    <Typography sx={{ mt: 1 }}>Deals are slowing down in <b>{stuck.stage}</b>.</Typography>
                    <Typography variant="body2" color="text.secondary">{stuck.stalledCount} deal{stuck.stalledCount === 1 ? '' : 's'} worth {money(stuck.stalledValue)} have been here longer than usual.</Typography>
                    <Button component={RouterLink} to="/pipeline" size="small" sx={{ mt: 1.5 }}>Review these deals</Button>
                  </>
                ) : <Typography color="text.secondary" sx={{ mt: 1 }}>No stalled deals. Everything is moving at a healthy pace.</Typography>}
              </Card>
            )}
            {can('tickets:read') && (
              <Card sx={{ p: 2.5 }}>
                <Stack direction="row" justifyContent="space-between" alignItems="center"><Typography variant="h6">Service levels</Typography>{sla.data?.avgFirstResponseMins != null && <Chip size="small" label={`${sla.data.avgFirstResponseMins} min avg reply`} />}</Stack>
                {slaTotal === 0 ? <Typography color="text.secondary" sx={{ mt: 1 }}>No open tickets right now.</Typography> : (
                  <Stack spacing={1.25} sx={{ mt: 1.5 }}>
                    {([['On track', sla.data.ok, 'success'], ['At risk', sla.data.at_risk, 'warning'], ['Past SLA', sla.data.breached, 'error']] as const).map(([label, n, color]) => (
                      <Box key={label}>
                        <Stack direction="row" justifyContent="space-between"><Typography variant="body2">{label}</Typography><Typography variant="body2" fontWeight={700}>{n}</Typography></Stack>
                        <LinearProgress variant="determinate" value={slaTotal ? (n / slaTotal) * 100 : 0} color={color} sx={{ height: 8, borderRadius: 4 }} />
                      </Box>
                    ))}
                  </Stack>
                )}
              </Card>
            )}
          </Stack>
        </Grid>
      </Grid>
    </>
  );
}
