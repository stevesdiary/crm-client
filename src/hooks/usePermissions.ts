import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';

interface Me { role: string; permissions: string[] }

/** What the signed-in user may do. The API enforces it; the UI uses it to hide what would be refused. */
export function usePermissions() {
  const { data, isLoading } = useQuery<Me>({
    queryKey: ['roles-me'],
    queryFn: async () => (await api.get('/api/v1/roles/me')).data,
    staleTime: 5 * 60_000,
  });
  const granted = data?.permissions ?? [];
  const can = (perm: string) => granted.includes('*') || granted.includes(perm) || granted.includes(`${perm.split(':')[0]}:*`);
  return { role: data?.role, can, isLoading };
}
