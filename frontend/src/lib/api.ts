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
export const formatDateTime = (value: string) => new Date(value).toLocaleString('en-GB', {
  timeZone: 'Asia/Dhaka', dateStyle: 'medium', timeStyle: 'short',
});
export const formatDate = (value: string) => new Date(value).toLocaleDateString('en-GB', {
  timeZone: 'Asia/Dhaka', dateStyle: 'medium',
});
export const formatTime = (value: string) => new Date(value).toLocaleTimeString('en-GB', {
  timeZone: 'Asia/Dhaka', hour: 'numeric', minute: '2-digit',
});

export type Role = 'PATIENT' | 'DOCTOR' | 'OWNER';
export type ApprovalStatus = 'PENDING' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED';
export type DoctorProfile = {
  id: string;
  branchId: string | null;
  requestedBranchId?: string | null;
  specialization: string;
  roomNumber?: string | null;
  requestedRoomNumber?: string | null;
  scheduleStartTime?: string | null;
  scheduleEndTime?: string | null;
  requestedScheduleStartTime?: string | null;
  requestedScheduleEndTime?: string | null;
  ownerRequestNote?: string | null;
  approvalStatus: ApprovalStatus;
  slotDurationMinutes: number;
  branch?: { id: string; name: string; address: string } | null;
  requestedBranch?: { id: string; name: string; address: string } | null;
};
export type User = {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  age?: number | null;
  createdAt?: string;
  doctor?: DoctorProfile | null;
  doctorProfile?: DoctorProfile | null;
};
export type Slot = { id: string; doctorId: string; branchId: string; startTime: string; endTime: string; isAvailable: boolean; isCancelled?: boolean };
export type Appointment = {
  id: string;
  status: string;
  queueNumber: number;
  version: number;
  patient?: { id: string; fullName: string; email: string; age?: number | null };
  slot: {
    startTime: string;
    endTime: string;
    doctorId: string;
    branch?: { id?: string; name: string };
    doctor?: {
      roomNumber?: string | null;
      user?: { fullName: string };
      specialization?: string;
    };
  };
};
