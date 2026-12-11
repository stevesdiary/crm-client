import { Box, Typography } from '@mui/material';
import React from 'react';

/** Friendly, never blank: says what this area is for and offers the next step. */
export function EmptyState({ icon, title, body, action }: { icon?: React.ReactNode; title: string; body?: string; action?: React.ReactNode }) {
  return (
    <Box sx={{ textAlign: 'center', py: 6, px: 2 }}>
      {icon && <Box sx={{ fontSize: 34, color: 'primary.main', opacity: 0.85, mb: 1 }}>{icon}</Box>}
      <Typography variant="subtitle1">{title}</Typography>
      {body && <Typography color="text.secondary" sx={{ maxWidth: 420, mx: 'auto', mt: 0.5 }}>{body}</Typography>}
      {action && <Box sx={{ mt: 2 }}>{action}</Box>}
    </Box>
  );
}
