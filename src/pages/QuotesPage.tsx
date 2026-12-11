import { Alert, Box, Button, Card, Dialog, DialogActions, DialogContent, DialogTitle, IconButton, MenuItem, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import Grid from '@mui/material/Grid';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { DeleteOutlined, FileDoneOutlined, PlusOutlined, ShoppingOutlined, TagsOutlined } from '@ant-design/icons';
import { Column, DataTable, EmptyState, FormDialog, PageHeader, StatusChip, useToast } from '../components/ui';
import { usePermissions } from '../hooks/usePermissions';
import { crm } from '../services/crm';
import { dateOnly, errorMessage, money } from '../lib/format';

interface Line { productId: string; description: string; quantity: number; unitPrice: string; discountPct: string }
const blank = (): Line => ({ productId: '', description: '', quantity: 1, unitPrice: '', discountPct: '' });

function QuoteEditor({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: (b: object) => Promise<unknown> }) {
  const products = useQuery({ queryKey: ['products'], queryFn: crm.products, enabled: open });
  const contacts = useQuery({ queryKey: ['contacts'], queryFn: crm.contacts, enabled: open });
  const deals = useQuery({ queryKey: ['opportunities'], queryFn: crm.opportunities, enabled: open });
  const [name, setName] = useState('');
  const [contactId, setContactId] = useState('');
  const [opportunityId, setOpportunityId] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [terms, setTerms] = useState('');
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const pickProduct = (i: number, id: string) => {
    const p = products.data?.find((x) => x.id === id);
    setLine(i, { productId: id, description: p?.name ?? '', unitPrice: p?.price != null ? String(Number(p.price)) : '' });
  };
  // Estimate only: the server recalculates everything from the line items
  const gross = lines.reduce((a, l) => a + l.quantity * Number(l.unitPrice || 0), 0);
  const discount = lines.reduce((a, l) => a + l.quantity * Number(l.unitPrice || 0) * (Number(l.discountPct || 0) / 100), 0);
  const tax = (gross - discount) * (Number(taxRate || 0) / 100);

  const save = async () => {
    setError(''); setBusy(true);
    try {
      await onSave({
        name, ...(contactId && { contactId }), ...(opportunityId && { opportunityId }), ...(taxRate && { taxRate: Number(taxRate) }),
        ...(validUntil && { validUntil: new Date(`${validUntil}T00:00:00`).toISOString() }), ...(terms && { terms }),
        items: lines.filter((l) => l.productId || l.description).map((l) => ({
          ...(l.productId && { productId: l.productId }), ...(l.description && { description: l.description }), quantity: Number(l.quantity),
          ...(l.unitPrice !== '' && { unitPrice: Number(l.unitPrice) }), ...(l.discountPct && { discountPct: Number(l.discountPct) }),
        })),
      });
      onClose(); setName(''); setLines([blank()]);
    } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="md">
      <DialogTitle>New quote</DialogTitle>
      <DialogContent>
        {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
        <Grid container spacing={2} sx={{ pt: 0.5 }}>
          <Grid item xs={12} sm={6}><TextField label="Quote name" fullWidth required value={name} onChange={(e) => setName(e.target.value)} /></Grid>
          <Grid item xs={12} sm={6}><TextField select label="Contact" fullWidth value={contactId} onChange={(e) => setContactId(e.target.value)}><MenuItem value=""><em>None</em></MenuItem>{contacts.data?.map((c) => <MenuItem key={c.id} value={c.id}>{c.firstName} {c.lastName}</MenuItem>)}</TextField></Grid>
          <Grid item xs={12} sm={6}><TextField select label="Linked deal" fullWidth value={opportunityId} onChange={(e) => setOpportunityId(e.target.value)} helperText="Accepting the quote closes this deal as won"><MenuItem value=""><em>None</em></MenuItem>{deals.data?.map((d) => <MenuItem key={d.id} value={d.id}>{d.name}</MenuItem>)}</TextField></Grid>
          <Grid item xs={6} sm={3}><TextField label="Tax %" type="number" fullWidth value={taxRate} onChange={(e) => setTaxRate(e.target.value)} inputProps={{ min: 0, max: 100 }} /></Grid>
          <Grid item xs={6} sm={3}><TextField label="Valid until" type="date" fullWidth InputLabelProps={{ shrink: true }} value={validUntil} onChange={(e) => setValidUntil(e.target.value)} /></Grid>
        </Grid>
        <Typography variant="subtitle1" sx={{ mt: 3, mb: 1 }}>Items</Typography>
        <Stack spacing={1.25}>
          {lines.map((l, i) => (
            <Grid container spacing={1} key={i} alignItems="center">
              <Grid item xs={12} sm={3}><TextField select label="Product" fullWidth value={l.productId} onChange={(e) => pickProduct(i, e.target.value)}><MenuItem value=""><em>Custom item</em></MenuItem>{products.data?.filter((p) => p.active).map((p) => <MenuItem key={p.id} value={p.id}>{p.name}</MenuItem>)}</TextField></Grid>
              <Grid item xs={12} sm={3}><TextField label="Description" fullWidth value={l.description} onChange={(e) => setLine(i, { description: e.target.value })} /></Grid>
              <Grid item xs={3} sm={1.5}><TextField label="Qty" type="number" fullWidth value={l.quantity} onChange={(e) => setLine(i, { quantity: Math.max(1, Number(e.target.value)) })} inputProps={{ min: 1 }} /></Grid>
              <Grid item xs={5} sm={2}><TextField label="Unit price" type="number" fullWidth value={l.unitPrice} onChange={(e) => setLine(i, { unitPrice: e.target.value })} inputProps={{ min: 0 }} /></Grid>
              <Grid item xs={3} sm={1.5}><TextField label="Disc. %" type="number" fullWidth value={l.discountPct} onChange={(e) => setLine(i, { discountPct: e.target.value })} inputProps={{ min: 0, max: 100 }} /></Grid>
              <Grid item xs={1} sm={1}><IconButton aria-label="Remove item" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} disabled={lines.length === 1}><DeleteOutlined /></IconButton></Grid>
            </Grid>
          ))}
        </Stack>
        <Button startIcon={<PlusOutlined />} onClick={() => setLines([...lines, blank()])} sx={{ mt: 1 }}>Add item</Button>
        <TextField label="Terms" fullWidth multiline minRows={2} sx={{ mt: 2 }} value={terms} onChange={(e) => setTerms(e.target.value)} />
        <Card sx={{ p: 2, mt: 2, bgcolor: '#f8fafb' }}>
          {[['Subtotal', gross], ['Discounts', -discount], [`Tax (${taxRate || 0}%)`, tax]].map(([k, v]) => <Stack key={k as string} direction="row" justifyContent="space-between"><Typography color="text.secondary">{k}</Typography><Typography>{money(v)}</Typography></Stack>)}
          <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}><Typography variant="h6">Estimated total</Typography><Typography variant="h6">{money(gross - discount + tax)}</Typography></Stack>
          <Typography variant="caption" color="text.secondary">The final total is calculated and saved by the server.</Typography>
        </Card>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={onClose}>Cancel</Button><Button variant="contained" disabled={busy || !name.trim()} onClick={save}>{busy ? 'Saving…' : 'Create quote'}</Button></DialogActions>
    </Dialog>
  );
}

function QuoteDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ['quote', id], queryFn: () => crm.quote(id!), enabled: !!id });
  const [html, setHtml] = useState('');
  const done = (msg: string) => { qc.invalidateQueries({ queryKey: ['quote', id] }); qc.invalidateQueries({ queryKey: ['quotes'] }); qc.invalidateQueries({ queryKey: ['orders'] }); toast(msg); };
  const fail = (e: unknown) => toast(errorMessage(e), 'error');
  const send = useMutation({ mutationFn: () => crm.sendQuote(id!), onSuccess: () => done('Quote marked as sent'), onError: fail });
  const accept = useMutation({ mutationFn: () => crm.acceptQuote(id!), onSuccess: (r: any) => done(`Accepted. Order ${r.order?.number} created.`), onError: fail });
  const reject = useMutation({ mutationFn: () => crm.rejectQuote(id!), onSuccess: () => done('Quote rejected'), onError: fail });
  const quote = q.data;
  const open = !!quote && ['draft', 'sent'].includes(quote.status);

  const preview = async () => setHtml((await crm.proposal(id!)).html);
  const printable = () => { const url = URL.createObjectURL(new Blob([html], { type: 'text/html' })); window.open(url, '_blank', 'noopener'); setTimeout(() => URL.revokeObjectURL(url), 60_000); };

  return (
    <Dialog open={!!id} onClose={() => { setHtml(''); onClose(); }} fullWidth maxWidth="md">
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>{quote?.number} · {quote?.name}<StatusChip value={quote?.status} size="medium" /></DialogTitle>
      <DialogContent>
        {html ? (
          <>
            <Box component="iframe" title="Proposal preview" sandbox="" srcDoc={html} sx={{ width: '100%', height: 480, border: '1px solid #e4e7eb', borderRadius: 2 }} />
            <Stack direction="row" spacing={1} sx={{ mt: 1.5 }}><Button onClick={() => setHtml('')}>Back to details</Button><Button variant="outlined" onClick={printable}>Open printable version</Button></Stack>
          </>
        ) : quote && (
          <>
            <DataTable rows={quote.items} rowKey={(l) => l.id} columns={[
              { key: 'description', label: 'Item', primary: true }, { key: 'quantity', label: 'Qty', align: 'right' },
              { key: 'unitPrice', label: 'Unit price', align: 'right', render: (l) => money(l.unitPrice, quote.currency) },
              { key: 'discountPct', label: 'Discount', align: 'right', render: (l) => `${Number(l.discountPct)}%` },
              { key: 'lineTotal', label: 'Total', align: 'right', render: (l) => <b>{money(l.lineTotal, quote.currency)}</b> },
            ] as Column<any>[]} />
            <Box sx={{ ml: 'auto', mt: 2, maxWidth: 320 }}>
              {[['Subtotal', quote.subtotal], ['Discounts', -Number(quote.discountTotal)], [`Tax (${Number(quote.taxRate)}%)`, quote.taxTotal]].map(([k, v]) => <Stack key={k as string} direction="row" justifyContent="space-between"><Typography color="text.secondary">{k}</Typography><Typography>{money(v, quote.currency)}</Typography></Stack>)}
              <Stack direction="row" justifyContent="space-between" sx={{ mt: 0.5 }}><Typography variant="h6">Total</Typography><Typography variant="h6">{money(quote.total, quote.currency)}</Typography></Stack>
            </Box>
            {quote.validUntil && <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>Valid until {dateOnly(quote.validUntil)}</Typography>}
            {quote.orders?.[0] && <Alert severity="success" sx={{ mt: 2 }}>Order {quote.orders[0].number} was created from this quote.</Alert>}
          </>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5, flexWrap: 'wrap', gap: 1 }}>
        <Button color="inherit" onClick={() => { setHtml(''); onClose(); }}>Close</Button>
        {!html && <Button variant="outlined" onClick={preview}>Preview proposal</Button>}
        {can('quotes:write') && open && <Button color="error" onClick={() => reject.mutate()}>Reject</Button>}
        {can('quotes:write') && quote?.status === 'draft' && <Button variant="outlined" onClick={() => send.mutate()}>Mark as sent</Button>}
        {can('quotes:write') && can('orders:write') && open && <Button variant="contained" onClick={() => accept.mutate()}>Customer accepted</Button>}
      </DialogActions>
    </Dialog>
  );
}

export default function QuotesPage() {
  const { can } = usePermissions();
  const toast = useToast();
  const qc = useQueryClient();
  const [tab, setTab] = useState(0);
  const [editor, setEditor] = useState(false);
  const [productOpen, setProductOpen] = useState(false);
  const [detail, setDetail] = useState<string | null>(null);
  const quotes = useQuery({ queryKey: ['quotes'], queryFn: () => crm.quotes() });
  const orders = useQuery({ queryKey: ['orders'], queryFn: crm.orders });
  const products = useQuery({ queryKey: ['products'], queryFn: crm.products });
  const create = useMutation({ mutationFn: crm.createQuote, onSuccess: (q: any) => { qc.invalidateQueries({ queryKey: ['quotes'] }); toast(`Quote ${q.number} created`); } });
  const addProduct = useMutation({ mutationFn: crm.createProduct, onSuccess: () => { qc.invalidateQueries({ queryKey: ['products'] }); toast('Product added'); } });
  const setStatus = useMutation({ mutationFn: ({ id, status }: { id: string; status: string }) => crm.setOrderStatus(id, status), onSuccess: () => { qc.invalidateQueries({ queryKey: ['orders'] }); toast('Order updated'); }, onError: (e) => toast(errorMessage(e), 'error') });

  return (
    <>
      <PageHeader title="Quotes & orders" subtitle="Build a quote in minutes, share a clean proposal, and turn an accepted quote into an order with one click."
        actions={<>{can('quotes:write') && <Button variant="outlined" onClick={() => setProductOpen(true)}>Add product</Button>}{can('quotes:write') && <Button variant="contained" onClick={() => setEditor(true)}>New quote</Button>}</>} />
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}>
        <Tab icon={<FileDoneOutlined />} iconPosition="start" label="Quotes" /><Tab icon={<ShoppingOutlined />} iconPosition="start" label="Orders" /><Tab icon={<TagsOutlined />} iconPosition="start" label="Products" />
      </Tabs>

      {tab === 0 && <DataTable rows={quotes.data} loading={quotes.isLoading} onRowClick={(q) => setDetail(q.id)} columns={[
        { key: 'number', label: 'Quote', primary: true, render: (q) => <b>{q.number}</b> }, { key: 'name', label: 'Name' },
        { key: 'total', label: 'Total', align: 'right', render: (q) => money(q.total, q.currency) },
        { key: 'status', label: 'Status', render: (q) => <StatusChip value={q.status} /> }, { key: 'createdAt', label: 'Created', render: (q) => dateOnly(q.createdAt) },
      ]} empty={<EmptyState icon={<FileDoneOutlined />} title="No quotes yet" body="Create a quote from scratch, or open a deal in the pipeline and choose “Create a quote” to start from it." action={can('quotes:write') && <Button variant="contained" onClick={() => setEditor(true)}>New quote</Button>} />} />}

      {tab === 1 && <DataTable rows={orders.data} loading={orders.isLoading} columns={[
        { key: 'number', label: 'Order', primary: true, render: (o) => <b>{o.number}</b> },
        { key: 'total', label: 'Total', align: 'right', render: (o) => money(o.total, o.currency) },
        { key: 'status', label: 'Status', render: (o) => <StatusChip value={o.status} /> }, { key: 'createdAt', label: 'Created', render: (o) => dateOnly(o.createdAt) },
        { key: 'act', label: '', align: 'right', render: (o) => can('orders:write') && !['fulfilled', 'cancelled'].includes(o.status) && (
          <Stack direction="row" spacing={1} justifyContent="flex-end">
            {o.status === 'pending' && <Button size="small" onClick={() => setStatus.mutate({ id: o.id, status: 'confirmed' })}>Confirm</Button>}
            <Button size="small" variant="outlined" onClick={() => setStatus.mutate({ id: o.id, status: 'fulfilled' })}>Mark fulfilled</Button>
            <Button size="small" color="error" onClick={() => setStatus.mutate({ id: o.id, status: 'cancelled' })}>Cancel</Button>
          </Stack>) },
      ]} empty={<EmptyState icon={<ShoppingOutlined />} title="No orders yet" body="Orders appear here automatically when a customer accepts a quote." />} />}

      {tab === 2 && <DataTable rows={products.data} loading={products.isLoading} columns={[
        { key: 'name', label: 'Product', primary: true, render: (p) => <b>{p.name}</b> }, { key: 'category', label: 'Category', render: (p) => p.category ?? '-' },
        { key: 'price', label: 'Price', align: 'right', render: (p) => (p.price != null ? money(p.price) : '-') }, { key: 'active', label: 'Status', render: (p) => <StatusChip value={p.active ? 'active' : 'paused'} /> },
      ]} empty={<EmptyState icon={<TagsOutlined />} title="Add what you sell" body="A product catalogue fills in prices for you when building quotes." action={can('quotes:write') && <Button variant="contained" onClick={() => setProductOpen(true)}>Add product</Button>} />} />}

      <QuoteEditor open={editor} onClose={() => setEditor(false)} onSave={(b) => create.mutateAsync(b)} />
      <QuoteDetail id={detail} onClose={() => setDetail(null)} />
      <FormDialog open={productOpen} onClose={() => setProductOpen(false)} title="New product" submitLabel="Add product" onSubmit={(v) => addProduct.mutateAsync(v)}
        fields={[{ name: 'name', label: 'Name', required: true }, { name: 'price', label: 'Price', type: 'number', half: true, min: 0 }, { name: 'category', label: 'Category', half: true }, { name: 'description', label: 'Description', type: 'textarea' }]} />
    </>
  );
}
