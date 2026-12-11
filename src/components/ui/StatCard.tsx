import { Box, Card, Skeleton, Typography } from '@mui/material';
import React from 'react';

interface Props { label: string; value: React.ReactNode; hint?: string; icon?: React.ReactNode; tone?: 'default' | 'good' | 'warn' | 'bad'; loading?: boolean }
const tones = { default: '#0f766e', good: '#15803d', warn: '#b45309', bad: '#b91c1c' };

export function StatCard({ label, value, hint, icon, tone = 'default', loading }: Props) {
  return (
    <Card sx={{ p: 2.25, height: '100%' }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
        <Typography variant="subtitle2">{label}</Typography>
        {icon && <Box sx={{ color: tones[tone], bgcolor: `${tones[tone]}14`, width: 34, height: 34, borderRadius: 2, display: 'grid', placeItems: 'center' }}>{icon}</Box>}
      </Box>
      {loading ? <Skeleton width={90} height={40} /> : <Typography variant="h5" sx={{ mt: 0.75, color: tone === 'default' ? 'text.primary' : tones[tone] }}>{value}</Typography>}
      {hint && <Typography variant="caption" color="text.secondary">{hint}</Typography>}
    </Card>
  );
}
