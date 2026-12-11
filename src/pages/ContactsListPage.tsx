import { Button, InputAdornment, Stack, TextField } from '@mui/material';
import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { ContactsOutlined, SearchOutlined } from '@ant-design/icons';
import { Column, DataTable, EmptyState, FormDialog, PageHeader, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { dateOnly, fullName } from '../lib/format';

export default function ContactsListPage() {
  const nav = useNavigate();
  const toast = useToast();
  const qc = useQueryClient();
  const { can } = usePermissions();
  const [search, setSearch] = useState('');
  const [open, setOpen] = useState(false);
  const { data, isLoading } = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts });
  const create = useMutation({ mutationFn: crm.createContact, onSuccess: () => { qc.invalidateQueries({ queryKey: ['contacts'] }); toast('Contact added'); } });

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (data ?? []).filter((c) => !q || [fullName(c), c.email, c.company, c.phone].some((v) => String(v ?? '').toLowerCase().includes(q)));
  }, [data, search]);

  const columns: Column<any>[] = [
    { key: 'name', label: 'Name', primary: true, render: (c) => <b>{fullName(c)}</b> },
    { key: 'company', label: 'Company', render: (c) => c.company ?? '-' },
    { key: 'email', label: 'Email', render: (c) => c.email ?? '-' },
    { key: 'phone', label: 'Phone', render: (c) => c.phone ?? '-' },
    { key: 'createdAt', label: 'Added', render: (c) => dateOnly(c.createdAt) },
  ];

  return (
    <>
      <PageHeader title="Contacts" subtitle="Everyone you do business with, and the full history of your conversations."
        actions={can('contacts:write') && <Button variant="contained" onClick={() => setOpen(true)}>Add contact</Button>} />
      <TextField placeholder="Search by name, company, email or phone" value={search} onChange={(e) => setSearch(e.target.value)} fullWidth sx={{ mb: 2, maxWidth: 480 }}
        InputProps={{ startAdornment: <InputAdornment position="start"><SearchOutlined /></InputAdornment> }} />
      <DataTable columns={columns} rows={rows} loading={isLoading} onRowClick={(c) => nav(`/contacts/${c.id}`)}
        empty={<EmptyState icon={<ContactsOutlined />} title={search ? 'No one matches that search' : 'Add your first contact'} body="Contacts keep every email, call and chat in one place so anyone on the team can pick up the thread." />} />
      <FormDialog open={open} onClose={() => setOpen(false)} title="New contact" submitLabel="Add contact" onSubmit={(v) => create.mutateAsync(v)}
        fields={[
          { name: 'firstName', label: 'First name', required: true, half: true }, { name: 'lastName', label: 'Last name', required: true, half: true },
          { name: 'email', label: 'Email', type: 'email', half: true }, { name: 'phone', label: 'Phone', half: true },
          { name: 'company', label: 'Company', half: true }, { name: 'jobTitle', label: 'Job title', half: true },
          { name: 'leadSource', label: 'How did they find you?', helper: 'For example referral, website or event' },
        ]} />
      <Stack />
    </>
  );
}
