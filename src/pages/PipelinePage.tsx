import { Box, Button, Card, Chip, Collapse, Menu, MenuItem, Paper, Stack, Tab, Tabs, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FunnelPlotOutlined, MoreOutlined, WarningOutlined } from '@ant-design/icons';
import { Column, DataTable, EmptyState, FormDialog, PageHeader, StatCard, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { compactMoney, dateOnly, errorMessage, money } from '../lib/format';

function DealCard({ card, stages, canMove, canQuote, onMove, onQuote }: { card: any; stages: string[]; canMove: boolean; canQuote: boolean; onMove: (stage: string) => void; onQuote: () => void }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const stale = card.daysInStage > 30;
  return (
    <Card draggable={canMove} onDragStart={(e) => e.dataTransfer.setData('text/deal', card.id)} sx={{ p: 1.5, mb: 1, cursor: canMove ? 'grab' : 'default', '&:active': { cursor: 'grabbing' }, '&:hover': { borderColor: 'primary.light' } }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Typography fontWeight={650} sx={{ pr: 1 }}>{card.name}</Typography>
        {(canMove || canQuote) && <Button size="small" color="inherit" sx={{ minWidth: 28, p: 0.25 }} aria-label="Deal actions" onClick={(e) => setAnchor(e.currentTarget)}><MoreOutlined /></Button>}
      </Stack>
      <Typography variant="h6" sx={{ my: 0.25 }}>{money(card.amount)}</Typography>
      <Stack direction="row" spacing={0.75} flexWrap="wrap" useFlexGap>
        <Chip size="small" variant="outlined" label={`${card.daysInStage}d in stage`} color={stale ? 'warning' : 'default'} icon={stale ? <WarningOutlined /> : undefined} />
        {card.expectedClose && <Chip size="small" variant="outlined" label={`Close ${dateOnly(card.expectedClose)}`} />}
      </Stack>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
        {canQuote && <MenuItem onClick={() => { setAnchor(null); onQuote(); }}>Create a quote</MenuItem>}
        {canMove && stages.filter((s) => s !== card.stage).map((s) => <MenuItem key={s} onClick={() => { setAnchor(null); onMove(s); }}>Move to {s}</MenuItem>)}
      </Menu>
    </Card>
  );
}

export default function PipelinePage() {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState(0);
  const [open, setOpen] = useState(false);
  const [over, setOver] = useState<string | null>(null);

  const board = useQuery({ queryKey: ['board'], queryFn: crm.board });
  const forecast = useQuery({ queryKey: ['forecast'], queryFn: () => crm.forecast(6) });
  const bottle = useQuery({ queryKey: ['bottlenecks'], queryFn: crm.bottlenecks });
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts, enabled: open });

  const refresh = () => ['board', 'forecast', 'bottlenecks', 'opportunities'].forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  const move = useMutation({ mutationFn: ({ id, stage }: { id: string; stage: string }) => crm.moveDeal(id, stage), onSuccess: (_, v) => { refresh(); toast(`Moved to ${v.stage}`); }, onError: (e) => toast(errorMessage(e), 'error') });
  const create = useMutation({ mutationFn: crm.createOpportunity, onSuccess: () => { refresh(); toast('Deal added'); } });
  const quote = useMutation({ mutationFn: crm.quoteFromDeal, onSuccess: (q: any) => toast(`Draft quote ${q.number} created. Find it under Quotes & orders.`), onError: (e) => toast(errorMessage(e), 'error') });

  const columns = board.data?.columns ?? [];
  const stageNames = columns.filter((c: any) => c.stage !== 'Unstaged').map((c: any) => c.stage);
  const totals = forecast.data?.totals;
  const openCount = useMemo(() => columns.filter((c: any) => !c.isWon && !c.isLost).reduce((a: number, c: any) => a + c.count, 0), [columns]);

  const bottleneckCols: Column<any>[] = [
    { key: 'stage', label: 'Stage', primary: true, render: (s) => <b>{s.stage}</b> },
    { key: 'openDeals', label: 'Open deals' },
    { key: 'avg', label: 'Typical time here', render: (s) => (s.avgDaysInStage != null ? `${s.avgDaysInStage} days` : 'Not enough history') },
    { key: 'stalled', label: 'Stalled', render: (s) => (s.stalledCount ? <Chip size="small" color="warning" label={`${s.stalledCount} deal${s.stalledCount === 1 ? '' : 's'} · ${money(s.stalledValue)}`} /> : <Chip size="small" color="success" label="Moving well" />) },
  ];

  return (
    <>
      <PageHeader title="Pipeline" subtitle="Drag deals between stages, spot where they get stuck, and see what you can expect to close."
        actions={can('pipeline:write') && <Button variant="contained" onClick={() => setOpen(true)}>Add deal</Button>} />
      <Grid container spacing={2} sx={{ mb: 2.5 }}>
        <Grid item xs={6} md={3}><StatCard label="Open deals" value={openCount} loading={board.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Pipeline value" value={compactMoney(totals?.pipeline)} loading={forecast.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Expected to close" value={compactMoney(totals?.weighted)} hint="weighted by stage probability" loading={forecast.isLoading} /></Grid>
        <Grid item xs={6} md={3}><StatCard label="Needs a date" value={compactMoney(totals?.unscheduled)} hint="open deals with no close date" tone={totals?.unscheduled ? 'warn' : 'default'} loading={forecast.isLoading} /></Grid>
      </Grid>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}><Tab label="Board" /><Tab label="Forecast" /><Tab label="Where deals get stuck" /></Tabs>

      {tab === 0 && (
        columns.length && columns.some((c: any) => c.count) ? (
          <Box sx={{ display: 'flex', gap: 1.5, overflowX: 'auto', pb: 2, alignItems: 'flex-start' }}>
            {columns.map((col: any) => (
              <Paper key={col.stage} variant="outlined"
                onDragOver={(e) => { if (can('pipeline:write')) { e.preventDefault(); setOver(col.stage); } }} onDragLeave={() => setOver(null)}
                onDrop={(e) => { e.preventDefault(); setOver(null); const id = e.dataTransfer.getData('text/deal'); if (id && col.stage !== 'Unstaged') move.mutate({ id, stage: col.stage }); }}
                sx={{ minWidth: 268, width: 268, p: 1.25, bgcolor: over === col.stage ? '#e6f4f2' : '#f8fafb', borderColor: over === col.stage ? 'primary.main' : 'divider', transition: 'background .15s' }}>
                <Stack direction="row" justifyContent="space-between" alignItems="baseline" sx={{ px: 0.5, mb: 1 }}>
                  <Typography fontWeight={700}>{col.stage}</Typography><Typography variant="caption" color="text.secondary">{col.count}</Typography>
                </Stack>
                <Typography variant="caption" color="text.secondary" sx={{ px: 0.5, display: 'block', mb: 1 }}>{money(col.total)} · {col.probability}% likely</Typography>
                {col.cards.map((card: any) => <DealCard key={card.id} card={card} stages={stageNames} canMove={can('pipeline:write')} canQuote={can('quotes:write')} onMove={(stage) => move.mutate({ id: card.id, stage })} onQuote={() => quote.mutate(card.id)} />)}
                {!col.cards.length && <Typography variant="body2" color="text.disabled" sx={{ p: 1.5, textAlign: 'center' }}>Drop a deal here</Typography>}
              </Paper>
            ))}
          </Box>
        ) : <Paper variant="outlined"><EmptyState icon={<FunnelPlotOutlined />} title="Your pipeline is empty" body="Add your first deal and move it through the stages as the conversation progresses." action={can('pipeline:write') && <Button variant="contained" onClick={() => setOpen(true)}>Add deal</Button>} /></Paper>
      )}

      {tab === 1 && (
        <Card sx={{ p: 2.5 }}>
          <Typography variant="h6">Forecast by month</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>"Commit" is deals at 75% or higher, the ones you can reasonably plan around.</Typography>
          <Box sx={{ height: 300 }}>
            <ResponsiveContainer>
              <BarChart data={forecast.data?.months ?? []} margin={{ left: -10 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e4e7eb" /><XAxis dataKey="month" tickLine={false} axisLine={false} />
                <YAxis tickFormatter={(v) => compactMoney(v)} tickLine={false} axisLine={false} width={64} /><Tooltip formatter={(v) => money(v)} /><Legend />
                <Bar dataKey="pipeline" name="Pipeline" fill="#99d5cf" radius={[6, 6, 0, 0]} /><Bar dataKey="weighted" name="Expected" fill="#0f766e" radius={[6, 6, 0, 0]} /><Bar dataKey="commit" name="Commit" fill="#2563eb" radius={[6, 6, 0, 0]} /><Bar dataKey="won" name="Won" fill="#15803d" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        </Card>
      )}

      {tab === 2 && (
        <>
          <Collapse in={!!bottle.data?.bottleneckStage}><Card sx={{ p: 2, mb: 2, borderColor: 'warning.main', bgcolor: '#fffbeb' }}><Typography><b>{bottle.data?.bottleneckStage}</b> is where the most value is stuck. A quick follow-up on those deals could get things moving.</Typography></Card></Collapse>
          <DataTable columns={bottleneckCols} rows={bottle.data?.stages} rowKey={(s) => s.stage} loading={bottle.isLoading} />
        </>
      )}

      <FormDialog open={open} onClose={() => setOpen(false)} title="New deal" submitLabel="Add deal" onSubmit={(v) => create.mutateAsync(v)}
        fields={[
          { name: 'name', label: 'Deal name', required: true }, { name: 'amount', label: 'Value', type: 'number', half: true, min: 0 },
          { name: 'stage', label: 'Stage', type: 'select', half: true, options: stageNames.map((s: string) => ({ value: s, label: s })) },
          { name: 'expectedClose', label: 'Expected close date', type: 'date', half: true },
          { name: 'contactId', label: 'Contact', type: 'select', half: true, options: (contacts.data ?? []).map((c: any) => ({ value: c.id, label: `${c.firstName} ${c.lastName}` })) },
        ]} />
    </>
  );
}
