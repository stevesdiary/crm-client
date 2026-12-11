import { Box, Card, Paper, Skeleton, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Typography, useMediaQuery, useTheme } from '@mui/material';
import React from 'react';

export interface Column<T> {
  key: string;
  label: string;
  render?: (row: T) => React.ReactNode;
  align?: 'left' | 'right' | 'center';
  /** shown as the card title on phones */
  primary?: boolean;
  width?: number | string;
}

interface Props<T> {
  columns: Column<T>[];
  rows: T[] | undefined;
  loading?: boolean;
  rowKey?: (row: T) => string;
  onRowClick?: (row: T) => void;
  empty?: React.ReactNode;
}

/** A table on desktop, a stack of readable cards on phones. */
export function DataTable<T extends Record<string, any>>({ columns, rows, loading, rowKey = (r) => r.id, onRowClick, empty }: Props<T>) {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const cell = (c: Column<T>, r: T) => (c.render ? c.render(r) : (r[c.key] ?? '-'));

  if (loading) {
    return <Paper variant="outlined" sx={{ p: 2 }}>{[0, 1, 2, 3].map((i) => <Skeleton key={i} height={44} />)}</Paper>;
  }
  if (!rows || rows.length === 0) return <Paper variant="outlined">{empty ?? <Typography sx={{ p: 4, textAlign: 'center' }} color="text.secondary">Nothing here yet.</Typography>}</Paper>;

  if (phone) {
    const primary = columns.find((c) => c.primary) ?? columns[0];
    return (
      <Box sx={{ display: 'grid', gap: 1.25 }}>
        {rows.map((r) => (
          <Card key={rowKey(r)} onClick={() => onRowClick?.(r)} sx={{ p: 2, cursor: onRowClick ? 'pointer' : 'default' }}>
            <Typography variant="subtitle1" sx={{ mb: 0.75 }}>{cell(primary, r)}</Typography>
            {columns.filter((c) => c !== primary).map((c) => (
              <Box key={c.key} sx={{ display: 'flex', justifyContent: 'space-between', gap: 2, py: 0.25 }}>
                <Typography variant="body2" color="text.secondary">{c.label}</Typography>
                <Typography variant="body2" component="div" sx={{ textAlign: 'right' }}>{cell(c, r)}</Typography>
              </Box>
            ))}
          </Card>
        ))}
      </Box>
    );
  }

  return (
    <TableContainer component={Paper} variant="outlined">
      <Table size="medium">
        <TableHead>
          <TableRow>{columns.map((c) => <TableCell key={c.key} align={c.align} sx={{ width: c.width }}>{c.label}</TableCell>)}</TableRow>
        </TableHead>
        <TableBody>
          {rows.map((r) => (
            <TableRow key={rowKey(r)} hover={!!onRowClick} onClick={() => onRowClick?.(r)} sx={{ cursor: onRowClick ? 'pointer' : 'default', '&:last-child td': { border: 0 } }}>
              {columns.map((c) => <TableCell key={c.key} align={c.align}>{cell(c, r)}</TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
