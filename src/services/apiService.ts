// API Service for TheraPakt Backend
const API_BASE_URL = (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

// Auth config
const AUTH0_ENABLED = ((import.meta as any).env?.VITE_AUTH0_ENABLED || 'true') === 'true';
const BASIC_USER = (import.meta as any).env?.VITE_BASIC_USER || 'therapakt';
const BASIC_PASS = (import.meta as any).env?.VITE_BASIC_PASS || 'therapakt123';
const AUTH_CREDENTIALS = btoa(`${BASIC_USER}:${BASIC_PASS}`);

// Tenant ID for all requests
const TENANT_ID = (import.meta as any).env?.VITE_TENANT_ID || '1';

// Development mode - backend yoksa mock data kullan
const USE_MOCK_DATA = false; // Backend'i dene, hata varsa mock data'ya düş

// Backend'den gelen veri yapısı
interface BackendClient {
  id: string;
  tenantId: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
  isDeleted: boolean;
  personId: string;
  person: {
    id: string;
    tenantId: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    isDeleted: boolean;
    firstName: string;
    lastName: string;
    birthDate: string;
    gender: string;
  };
  caregiver: {
    id: string;
    tenantId: number;
    createdAt: string;
    updatedAt: string;
    deletedAt: string | null;
    isDeleted: boolean;
    firstName: string;
    lastName: string;
    birthDate: string;
    gender: string;
  } | null;
}

// Frontend'de kullanacağımız basitleştirilmiş Client interface
interface Client {
  id: string;
  tenantId?: number;
  firstName: string;
  lastName: string;
  gender: string;
  birthDate: string;
  birthYear: number;
  age?: number;
  caregiver?: {
    id: string;
    firstName: string;
    lastName: string;
    gender: string;
  } | null;
  isMinor?: boolean; // 18 yaş altı mı?
}

// Mock data for development - Backend'deki test verilerine uygun
const MOCK_CLIENTS: Client[] = [
  {
    id: '1',
    firstName: 'Ahmet',
    lastName: 'Yılmaz',
    gender: 'male',
    birthDate: '1990-05-15',
    birthYear: 1990,
    age: 34,
    caregiver: null, // Yetişkin - kendisi caregiver
    isMinor: false
  },
  {
    id: '2',
    firstName: 'Ayşe',
    lastName: 'Demir',
    gender: 'female',
    birthDate: '1985-08-20',
    birthYear: 1985,
    age: 39,
    caregiver: null, // Yetişkin - kendisi caregiver
    isMinor: false
  },
  {
    id: '3',
    firstName: 'Fatma',
    lastName: 'Özkan',
    gender: 'female',
    birthDate: '2015-03-25',
    birthYear: 2015,
    age: 9,
    caregiver: {
      id: '4',
      firstName: 'Murat',
      lastName: 'Özkan',
      gender: 'male'
    },
    isMinor: true
  },
  {
    id: '4',
    firstName: 'Can',
    lastName: 'Yılmaz',
    gender: 'male',
    birthDate: '2018-07-18',
    birthYear: 2018,
    age: 6,
    caregiver: {
      id: '5',
      firstName: 'Sevgi',
      lastName: 'Yılmaz',
      gender: 'female'
    },
    isMinor: true
  }
];

// Backend verisini frontend formatına dönüştürme
const transformBackendClient = (backendClient: BackendClient): Client => {
  const birthYear = new Date(backendClient.person.birthDate).getFullYear();
  const age = new Date().getFullYear() - birthYear;
  const isMinor = age < 18;

  return {
    id: backendClient.id,
    tenantId: backendClient.tenantId,
    firstName: backendClient.person.firstName,
    lastName: backendClient.person.lastName,
    gender: backendClient.person.gender === 'M' ? 'male' : 'female', // Dil bağımsız anahtar
    birthDate: backendClient.person.birthDate,
    birthYear: birthYear,
    age: age,
    isMinor: isMinor,
    caregiver: backendClient.caregiver ? {
      id: backendClient.caregiver.id,
      firstName: backendClient.caregiver.firstName,
      lastName: backendClient.caregiver.lastName,
      gender: backendClient.caregiver.gender === 'M' ? 'male' : 'female'
    } : null
  };
};

// API Response wrapper
interface ApiResponse<T> {
  data: T;
  status: number;
}

// HTTP request helper
async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE_URL}${endpoint}`;

  // Choose auth header: Bearer (Auth0) if available, else Basic
  let authorizationHeader: string | undefined = undefined;
  if (AUTH0_ENABLED) {
    // Access token retrieval strategy:
    // 1) from localStorage key 'AUTH0_ACCESS_TOKEN'
    // 2) or from a global getter window.getAccessToken (if app provides)
    const stored = typeof window !== 'undefined' ? window.localStorage.getItem('AUTH0_ACCESS_TOKEN') : null;
    const token = stored || (typeof (window as any) !== 'undefined' && (window as any).getAccessToken?.());
    if (token) {
      authorizationHeader = `Bearer ${token}`;
    }
  }
  if (!authorizationHeader) {
    authorizationHeader = `Basic ${AUTH_CREDENTIALS}`;
  }

  const defaultHeaders = {
    'Content-Type': 'application/json',
    'Authorization': authorizationHeader,
    'X-Tenant-Id': TENANT_ID,
  } as Record<string, string>;

  const config: RequestInit = {
    ...options,
    headers: {
      ...defaultHeaders,
      ...options.headers,
    },
  };

  try {
    const response = await fetch(url, config);
    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`HTTP ${response.status} ${response.statusText}${text ? ' - ' + text : ''}`);
    }
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      return await response.json();
    }
    // no content or non-json
    return undefined as unknown as T;
  } catch (error) {
    console.error('API Request failed:', error);
    throw error;
  }
}

// Client API methods
const clientApi = {
  // Tüm client'ları getir (paged)
  getAllClients: async (params?: { page?: number; size?: number; sort?: string; q?: string }): Promise<Client[]> => {
    if (USE_MOCK_DATA) {
      // Mock data kullan - backend yoksa
      return new Promise((resolve) => {
        setTimeout(() => {
          resolve(MOCK_CLIENTS);
        }, 500); // API çağrısını simüle et
      });
    }

    try {
      const page = params?.page ?? 0;
      const size = params?.size ?? 20;
      const sort = params?.sort ?? 'createdAt,desc';
      const q = params?.q ? `&q=${encodeURIComponent(params.q)}` : '';
      const resp = await apiRequest<{ content: BackendClient[] }>(`/clients?page=${page}&size=${size}&sort=${encodeURIComponent(sort)}${q}`);
      const backendClients = resp?.content ?? [];
      return backendClients.map(transformBackendClient);
    } catch (error) {
      console.warn('Backend API unavailable, using mock data:', error);
      return MOCK_CLIENTS;
    }
  },

  // ID ile client getir
  getClientById: async (id: string): Promise<Client> => {
    const backendClient = await apiRequest<BackendClient>(`/clients/${id}`);
    return transformBackendClient(backendClient);
  },

  // Yeni client oluştur
  createClient: async (client: Omit<Client, 'id'>): Promise<Client> => {
    const backendClient = await apiRequest<BackendClient>('/clients', {
      method: 'POST',
      body: JSON.stringify(client),
    });
    return transformBackendClient(backendClient);
  },

  // Client güncelle
  updateClient: async (id: string, client: Partial<Client>): Promise<Client> => {
    const backendClient = await apiRequest<BackendClient>(`/clients/${id}`, {
      method: 'PUT',
      body: JSON.stringify(client),
    });
    return transformBackendClient(backendClient);
  },

  // Client sil
  deleteClient: async (id: string): Promise<void> => {
    return apiRequest<void>(`/clients/${id}`, {
      method: 'DELETE',
    });
  },
  // Yeni client oluştur (IDs)
  createClientByIds: async (personId: string, caregiverId?: string | null): Promise<Client> => {
    const payload: any = { personId };
    if (caregiverId) payload.caregiverId = caregiverId;
    const backendClient = await apiRequest<BackendClient>('/clients', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return transformBackendClient(backendClient);
  },
};

export default clientApi;
