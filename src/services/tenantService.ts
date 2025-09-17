// Tenant API Service
const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';
const AUTH0_ENABLED = ((import.meta as any).env?.VITE_AUTH0_ENABLED || 'true') === 'true';
const BASIC_USER = (import.meta as any).env?.VITE_BASIC_USER || 'therapakt';
const BASIC_PASS = (import.meta as any).env?.VITE_BASIC_PASS || 'therapakt123';
const AUTH_CREDENTIALS = btoa(`${BASIC_USER}:${BASIC_PASS}`);

export interface TenantDto {
  id: number;
  name: string;
  description?: string;
  tenantType?: 'TRIAL' | 'PREMIUM';
  website?: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface PageResult<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number; // zero-based page index
}

export interface CreateTenantRequest {
  name: string;
  description?: string;
  tenantType?: 'TRIAL' | 'PREMIUM';
  website?: string;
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
  };

  const resp = await fetch(url, { ...options, headers });
  if (!resp.ok) {
    const text = await resp.text();
    throw new Error(`HTTP ${resp.status} ${resp.statusText} - ${text}`);
  }
  return resp.json();
}

export const tenantService = {
  list: async (params?: { page?: number; size?: number; sort?: string; q?: string; active?: boolean; type?: string }): Promise<PageResult<TenantDto>> => {
    const page = params?.page ?? 0;
    const size = params?.size ?? 20;
    const sort = params?.sort ?? 'createdAt,desc';
    const q = params?.q ? `&q=${encodeURIComponent(params.q)}` : '';
    const active = typeof params?.active === 'boolean' ? `&active=${params?.active}` : '';
    const type = params?.type ? `&type=${encodeURIComponent(params.type)}` : '';
    return apiRequest<PageResult<TenantDto>>(`/tenants?page=${page}&size=${size}&sort=${encodeURIComponent(sort)}${q}${active}${type}`);
  },
  create: async (payload: CreateTenantRequest) => {
    return apiRequest<TenantDto>(`/tenants`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update: async (id: number, patch: Partial<TenantDto>) => {
    return apiRequest<TenantDto>(`/tenants/${id}`, {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },
};
