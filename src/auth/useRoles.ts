import { useEffect, useMemo, useState } from 'react';
import { useAuth0 } from '@auth0/auth0-react';

const ROLES_CLAIM = 'https://therapakt.com/roles';

function decodeJwt(token: string): any | null {
  try {
    const [, payload] = token.split('.');
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(json);
  } catch {
    return null;
  }
}

function normalizeRoles(raw: any): string[] {
  const list: string[] = Array.isArray(raw) ? raw : [];
  return list
    .filter((r) => typeof r === 'string')
    .map((r) => r.trim())
    .filter(Boolean)
    .map((r) => (r.toUpperCase().startsWith('ROLE_') ? r.toUpperCase().slice(5) : r.toUpperCase()));
}

export function useRoles() {
  const { isAuthenticated, user } = useAuth0();
  const [roles, setRoles] = useState<string[]>([]);

  useEffect(() => {
    function updateFromToken() {
      const token = typeof window !== 'undefined' ? window.localStorage.getItem('AUTH0_ACCESS_TOKEN') : null;
      if (token) {
        const payload = decodeJwt(token);
        if (import.meta.env?.DEV) {
          // eslint-disable-next-line no-console
          console.debug('JWT payload (debug):', payload);
        }
        const r = (payload?.[ROLES_CLAIM] as string[]) || payload?.roles || payload?.permissions || [];
        setRoles(normalizeRoles(r));
        return;
      }
      // Fallback to id token user fields (rare)
      const idTokenRoles = (user as any)?.[ROLES_CLAIM] || (user as any)?.roles || [];
      setRoles(normalizeRoles(idTokenRoles));
    }

    // Initial read
    updateFromToken();

    // Listen for token ready/cleared events from Auth0ProviderWithToken
    const onReady = () => updateFromToken();
    const onCleared = () => setRoles([]);
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'AUTH0_ACCESS_TOKEN') updateFromToken();
    };
    if (typeof window !== 'undefined') {
      window.addEventListener('auth-ready', onReady);
      window.addEventListener('auth-cleared', onCleared);
      window.addEventListener('storage', onStorage);
    }

    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('auth-ready', onReady);
        window.removeEventListener('auth-cleared', onCleared);
        window.removeEventListener('storage', onStorage);
      }
    };
  }, [isAuthenticated, user]);

  const hasRole = useMemo(() => (role: string) => roles.includes(role), [roles]);

  return { roles, hasRole, isAuthenticated };
}
