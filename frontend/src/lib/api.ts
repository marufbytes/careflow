const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3001';

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = typeof window === 'undefined' ? null : localStorage.getItem('careflow_token');
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = Array.isArray(body.message) ? body.message.join(', ') : body.message || message;
    } catch {
      // Keep the status message when the response has no JSON body.
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const apiUrl = API_URL;

export type Role = 'PATIENT' | 'DOCTOR' | 'ADMIN';
export type User = { id: string; fullName: string; email: string; role: Role; doctorProfile?: { id: string } | null };
export type Slot = { id: string; doctorId: string; branchId: string; startTime: string; endTime: string; isAvailable: boolean };
export type Appointment = {
  id: string;
  status: string;
  queueNumber: number;
  version: number;
  patient?: { id: string; fullName: string; email: string };
  slot: {
    startTime: string;
    endTime: string;
    doctorId: string;
    branch?: { name: string };
    doctor?: { user?: { fullName: string }; specialization?: string };
  };
};
