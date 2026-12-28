'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/navbar';
import { api, type Appointment } from '@/lib/api';

type Audit = { id: string; action: string; entityType: string; entityId: string; oldValue?: { status?: string } | null; newValue?: { status?: string } | null; createdAt: string; actor?: { fullName: string; role: string } };
const dateTime = (value: string) => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export default function AdminPage() {
  const router = useRouter(); const [appointments, setAppointments] = useState<Appointment[]>([]); const [logs, setLogs] = useState<Audit[]>([]); const [error, setError] = useState('');
  const loadAppointments = useCallback(async () => setAppointments(await api<Appointment[]>('/appointments')), []);
  useEffect(() => { if (!localStorage.getItem('careflow_token')) { router.replace('/login'); return; } void Promise.all([loadAppointments(), api<Audit[]>('/audit-logs').then(setLogs)]).catch(e => setError(e.message)); }, [router, loadAppointments]);
  async function checkIn(a: Appointment) {
    setError('');
    try { await api(`/appointments/${a.id}/status`, { method: 'PATCH', body: JSON.stringify({ status: 'CHECKED_IN', version: a.version }) }); await loadAppointments(); }
    catch (e) { setError(e instanceof Error && 'status' in e && e.status === 409 ? 'This appointment changed elsewhere. Refresh and try again.' : e instanceof Error ? e.message : 'Could not check in'); }
  }
  return <PageShell title="Admin dashboard">{error && <p role="alert" className="mb-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}
    <section className="overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm"><div className="px-5 py-4"><h2 className="font-semibold">Appointments across branches</h2></div><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Patient</th><th className="px-5 py-3">Doctor / branch</th><th className="px-5 py-3">Time</th><th className="px-5 py-3">Queue</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Action</th></tr></thead><tbody className="divide-y divide-slate-100">{appointments.map(a => <tr key={a.id}><td className="px-5 py-3 font-medium">{a.patient?.fullName ?? 'Patient'}</td><td className="px-5 py-3">{a.slot.doctor?.user?.fullName ?? 'Doctor'}<span className="block text-xs text-slate-400">{a.slot.branch?.name}</span></td><td className="px-5 py-3">{dateTime(a.slot.startTime)}</td><td className="px-5 py-3">#{a.queueNumber}</td><td className="px-5 py-3">{a.status.replaceAll('_', ' ')}</td><td className="px-5 py-3">{a.status === 'BOOKED' && <button onClick={() => void checkIn(a)} className="rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Check in</button>}</td></tr>)}</tbody></table>{appointments.length === 0 && <p className="px-5 pb-5 text-sm text-slate-500">No appointments found.</p>}</section>
    <section className="mt-5 overflow-x-auto rounded-2xl border border-blue-100 bg-white shadow-sm"><div className="px-5 py-4"><h2 className="font-semibold">Audit logs</h2></div><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3">Actor</th><th className="px-5 py-3">Action</th><th className="px-5 py-3">Entity</th><th className="px-5 py-3">Old status</th><th className="px-5 py-3">New status</th><th className="px-5 py-3">When</th></tr></thead><tbody className="divide-y divide-slate-100">{logs.map(log => <tr key={log.id}><td className="px-5 py-3">{log.actor?.fullName ?? '—'}<span className="block text-xs text-slate-400">{log.actor?.role ?? ''}</span></td><td className="px-5 py-3">{log.action}</td><td className="px-5 py-3">{log.entityType}</td><td className="px-5 py-3">{log.oldValue?.status ?? '—'}</td><td className="px-5 py-3">{log.newValue?.status ?? '—'}</td><td className="px-5 py-3">{dateTime(log.createdAt)}</td></tr>)}</tbody></table>{logs.length === 0 && <p className="px-5 pb-5 text-sm text-slate-500">No audit records yet.</p>}</section>
  </PageShell>;
}
