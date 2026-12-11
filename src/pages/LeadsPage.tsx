import { Alert, Box, Button, Chip, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Tab, Tabs, TextField, Tooltip, Typography } from '@mui/material';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DeleteOutlined, PlusOutlined, ThunderboltOutlined, TeamOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { Column, DataTable, EmptyState, FormDialog, PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { errorMessage, fullName } from '../lib/format';

const FIELDS = ['firstName', 'lastName', 'email', 'phone', 'company', 'jobTitle', 'leadSource', 'status', 'score'];
const OPS = [['contains', 'contains'], ['eq', 'is'], ['neq', 'is not'], ['gte', 'at least'], ['lte', 'at most'], ['not_empty', 'is filled in'], ['is_empty', 'is empty']];

function ScoreChip({ lead }: { lead: any }) {
  if (lead.score == null) return <Chip size="small" label="Not scored" variant="outlined" />;
  const color = lead.score >= 60 ? 'success' : lead.score >= 30 ? 'warning' : 'default';
  const factors: { factor: string; points: number }[] = lead.scoreFactors ?? [];
  return (
    <Tooltip title={factors.length ? <Box>{factors.map((f) => <div key={f.factor}>{f.points > 0 ? '+' : ''}{f.points} · {f.factor}</div>)}</Box> : 'Recalculate to see why'}>
      <Chip size="small" color={color as any} label={`${lead.score} / 100`} />
    </Tooltip>
  );
}

function SmartListDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (b: object) => Promise<unknown> }) {
  const [name, setName] = useState('');
  const [entity, setEntity] = useState<'lead' | 'contact'>('lead');
  const [filters, setFilters] = useState<any[]>([{ field: 'company', op: 'contains', value: '' }]);
  const [error, setError] = useState('');
  const save = async () => {
    setError('');
    try {
      await onSave({ name, entityType: entity, filters: filters.map((f) => ({ ...f, value: ['gte', 'lte'].includes(f.op) ? Number(f.value) : f.value })) });
      onClose(); setName(''); setFilters([{ field: 'company', op: 'contains', value: '' }]);
    } catch (e) { setError(errorMessage(e)); }
  };
  const fields = entity === 'lead' ? FIELDS : FIELDS.filter((f) => !['status', 'score'].includes(f));
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>New smart list</DialogTitle>
      <DialogContent>
        <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>A smart list always shows the people who match your rules right now, so it never goes stale. Use one as a campaign audience.</Typography>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Stack spacing={2}>
          <TextField label="List name" value={name} onChange={(e) => setName(e.target.value)} fullWidth />
          <TextField select label="Who is on this list?" value={entity} onChange={(e) => setEntity(e.target.value as any)} fullWidth><MenuItem value="lead">Leads</MenuItem><MenuItem value="contact">Contacts</MenuItem></TextField>
          {filters.map((f, i) => (
            <Stack key={i} direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <TextField select label="Field" value={f.field} onChange={(e) => setFilters(filters.map((x, j) => j === i ? { ...x, field: e.target.value } : x))} sx={{ minWidth: 140 }}>{fields.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}</TextField>
              <TextField select label="Rule" value={f.op} onChange={(e) => setFilters(filters.map((x, j) => j === i ? { ...x, op: e.target.value } : x))} sx={{ minWidth: 130 }}>{OPS.map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField>
              {!['is_empty', 'not_empty'].includes(f.op) && <TextField label="Value" value={f.value} onChange={(e) => setFilters(filters.map((x, j) => j === i ? { ...x, value: e.target.value } : x))} fullWidth />}
              <IconButton aria-label="Remove rule" onClick={() => setFilters(filters.filter((_, j) => j !== i))} disabled={filters.length === 1}><DeleteOutlined /></IconButton>
            </Stack>
          ))}
          <Button startIcon={<PlusOutlined />} onClick={() => setFilters([...filters, { field: 'company', op: 'contains', value: '' }])} sx={{ alignSelf: 'flex-start' }}>Add another rule</Button>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button variant="contained" onClick={save} disabled={!name.trim()}>Save list</Button></DialogActions>
    </Dialog>
  );
}

export default function LeadsPage() {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState(0);
  const [listId, setListId] = useState('');
  const [leadOpen, setLeadOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  const leads = useQuery({ queryKey: ['leads'], queryFn: crm.leads });
  const lists = useQuery({ queryKey: ['smart-lists'], queryFn: () => crm.smartLists(), enabled: can('smartlists:read') });
  const results = useQuery({ queryKey: ['smart-list-results', listId], queryFn: () => crm.smartListResults(listId), enabled: !!listId });
  const createLead = useMutation({ mutationFn: crm.createLead, onSuccess: () => { qc.invalidateQueries({ queryKey: ['leads'] }); toast('Lead added'); } });
  const recalc = useMutation({ mutationFn: crm.recalcScores, onSuccess: (r: any) => { qc.invalidateQueries({ queryKey: ['leads'] }); toast(`Scores refreshed for ${r.updated} lead${r.updated === 1 ? '' : 's'}`); } });
  const createList = useMutation({ mutationFn: crm.createSmartList, onSuccess: () => { qc.invalidateQueries({ queryKey: ['smart-lists'] }); toast('Smart list saved'); } });
  const delList = useMutation({ mutationFn: crm.deleteSmartList, onSuccess: () => { qc.invalidateQueries({ queryKey: ['smart-lists'] }); setListId(''); toast('List removed'); } });

  const activeList = lists.data?.find((l) => l.id === listId);
  const showingList = !!listId && activeList?.entityType === 'lead';
  const rows = showingList ? results.data?.rows : leads.data;

  const columns: Column<any>[] = [
    { key: 'name', label: 'Name', primary: true, render: (l) => <b>{fullName(l)}</b> },
    { key: 'company', label: 'Company', render: (l) => l.company ?? '-' },
    { key: 'leadSource', label: 'Source', render: (l) => l.leadSource ?? '-' },
    { key: 'score', label: 'Score', render: (l) => <ScoreChip lead={l} /> },
    { key: 'status', label: 'Status', render: (l) => <StatusChip value={l.status} /> },
  ];

  return (
    <>
      <PageHeader title="Leads" subtitle="Know who to call next. Every lead gets a score you can explain, and smart lists keep your segments up to date."
        actions={<>
          {can('leads:write') && <Button startIcon={<ThunderboltOutlined />} variant="outlined" onClick={() => recalc.mutate()} disabled={recalc.isPending}>Refresh scores</Button>}
          {can('leads:write') && <Button variant="contained" onClick={() => setLeadOpen(true)}>Add lead</Button>}
        </>} />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab icon={<TeamOutlined />} iconPosition="start" label="Leads" />
        {can('smartlists:read') && <Tab icon={<UnorderedListOutlined />} iconPosition="start" label={`Smart lists${lists.data?.length ? ` (${lists.data.length})` : ''}`} />}
      </Tabs>

      {tab === 0 && (
        <>
          {can('smartlists:read') && !!lists.data?.length && (
            <TextField select label="Show" value={listId} onChange={(e) => setListId(e.target.value)} sx={{ mb: 2, minWidth: 260 }}>
              <MenuItem value="">All leads</MenuItem>
              {lists.data.filter((l) => l.entityType === 'lead').map((l) => <MenuItem key={l.id} value={l.id}>{l.name}</MenuItem>)}
            </TextField>
          )}
          <DataTable columns={columns} rows={rows} loading={leads.isLoading || (showingList && results.isLoading)}
            empty={<EmptyState icon={<TeamOutlined />} title="No leads here yet" body="Add a lead, import a list, or publish a landing page and new enquiries will show up on their own." action={can('leads:write') && <Button variant="contained" onClick={() => setLeadOpen(true)}>Add lead</Button>} />} />
        </>
      )}

      {tab === 1 && (
        <>
          <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>{can('smartlists:write') && <Button variant="contained" onClick={() => setListOpen(true)}>New smart list</Button>}</Stack>
          <DataTable rows={lists.data} loading={lists.isLoading}
            columns={[
              { key: 'name', label: 'List', primary: true, render: (l) => <b>{l.name}</b> },
              { key: 'entityType', label: 'For', render: (l) => (l.entityType === 'lead' ? 'Leads' : 'Contacts') },
              { key: 'rules', label: 'Rules', render: (l) => `${(l.filters as any[]).length} rule${(l.filters as any[]).length === 1 ? '' : 's'}` },
              { key: 'actions', label: '', align: 'right', render: (l) => can('smartlists:write') && <Button size="small" color="error" onClick={(e) => { e.stopPropagation(); delList.mutate(l.id); }}>Delete</Button> },
            ]}
            empty={<EmptyState icon={<UnorderedListOutlined />} title="Build your first smart list" body="For example: leads scoring 60 or more, or contacts at companies in your target industry." />} />
        </>
      )}

      <FormDialog open={leadOpen} onClose={() => setLeadOpen(false)} title="New lead" submitLabel="Add lead" onSubmit={(v) => createLead.mutateAsync(v)}
        fields={[
          { name: 'firstName', label: 'First name', required: true, half: true }, { name: 'lastName', label: 'Last name', required: true, half: true },
          { name: 'email', label: 'Email', type: 'email', half: true }, { name: 'phone', label: 'Phone', half: true },
          { name: 'company', label: 'Company', half: true }, { name: 'jobTitle', label: 'Job title', half: true },
          { name: 'leadSource', label: 'Source', type: 'select', options: ['referral', 'website', 'webinar', 'event', 'partner', 'social', 'cold'].map((v) => ({ value: v, label: v })) },
        ]} />
      <SmartListDialog open={listOpen} onClose={() => setListOpen(false)} onSave={(b) => createList.mutateAsync(b)} />
    </>
  );
}
