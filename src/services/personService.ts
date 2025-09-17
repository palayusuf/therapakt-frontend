// Person API Service
const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const AUTH0_ENABLED = ((import.meta as any).env?.VITE_AUTH0_ENABLED || 'true') === 'true';
const BASIC_USER = (import.meta as any).env?.VITE_BASIC_USER || 'therapakt';
const BASIC_PASS = (import.meta as any).env?.VITE_BASIC_PASS || 'therapakt123';
const AUTH_CREDENTIALS = btoa(`${BASIC_USER}:${BASIC_PASS}`);
const TENANT_ID = (import.meta as any).env?.VITE_TENANT_ID || '1';

export interface PersonSummary {
  id: string;
  firstName: string;
  lastName: string;
  birthDate?: string;
  gender?: string; // 'M' | 'F'
}

async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  let authorizationHeader: string | undefined = undefined;
  if (AUTH0_ENABLED) {
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('AUTH0_ACCESS_TOKEN') : null;
    if (stored) authorizationHeader = `Bearer ${stored}`;
  }
  if (!authorizationHeader) authorizationHeader = `Basic ${AUTH_CREDENTIALS}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Authorization': authorizationHeader,
    'X-Tenant-Id': TENANT_ID,
    ...(options.headers as Record<string, string> | undefined),
  };

  const resp = await fetch(url, { ...options, headers });
  if (!resp.ok) {
    const text = await resp.text().catch(() => '');
    throw new Error(`HTTP ${resp.status} ${resp.statusText}${text ? ' - ' + text : ''}`);
  }
  const ct = resp.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    return resp.json();
  }
  return undefined as unknown as T;
}

export const personService = {
  search: async (q: string, page = 0, size = 10) => {
    const enc = encodeURIComponent(q);
    return apiRequest<{ content: PersonSummary[] }>(`/persons?page=${page}&size=${size}&q=${enc}`);
  },
  list: async (page = 0, size = 10) => {
    return apiRequest<{ content: PersonSummary[] }>(`/persons?page=${page}&size=${size}`);
  },
  create: async (firstName: string, lastName: string, birthDate?: string, gender?: string) => {
    const payload: any = { firstName, lastName };
    if (birthDate) payload.birthDate = birthDate; // yyyy-MM-dd
    if (gender) payload.gender = gender; // 'M' | 'F'
    // Try JSON first
    try {
      return await apiRequest<PersonSummary>(`/persons`, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    } catch (err) {
      // Fallback to form-urlencoded (some backends prefer @RequestParam)
      const params = new URLSearchParams();
      params.set('firstName', firstName);
      params.set('lastName', lastName);
      if (birthDate) params.set('birthDate', birthDate);
      if (gender) params.set('gender', gender);

      // Manual fetch to override content-type
      const url = `${API_BASE_URL}/persons`;
      // Compose auth header similarly
      let authorizationHeader: string | undefined = undefined;
      if (AUTH0_ENABLED) {
        const stored = typeof window !== 'undefined' ? window.localStorage.getItem('AUTH0_ACCESS_TOKEN') : null;
        if (stored) authorizationHeader = `Bearer ${stored}`;
      }
      if (!authorizationHeader) authorizationHeader = `Basic ${AUTH_CREDENTIALS}`;

      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': authorizationHeader,
          'X-Tenant-Id': TENANT_ID,
        },
        body: params.toString(),
      });
      if (!resp.ok) {
        const text = await resp.text().catch(() => '');
        throw new Error(`HTTP ${resp.status} ${resp.statusText}${text ? ' - ' + text : ''}`);
      }
      return await resp.json() as PersonSummary;
    }
  },
};
