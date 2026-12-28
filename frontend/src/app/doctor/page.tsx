'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/navbar';
import { api, ApiError, type Appointment, type User } from '@/lib/api';

const time = (value: string) => new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
export default function DoctorPage() {
  const router = useRouter(); const [appointments, setAppointments] = useState<Appointment[]>([]); const [error, setError] = useState(''); const [notice, setNotice] = useState(''); const [busy, setBusy] = useState(false);
  const load = useCallback(async () => { const rows = await api<Appointment[]>('/appointments'); rows.sort((a, b) => a.queueNumber - b.queueNumber); setAppointments(rows); }, []);
  useEffect(() => { if (!localStorage.getItem('careflow_token')) { router.replace('/login'); return; } void load().catch(e => setError(e.message)); }, [router, load]);
  async function update(a: Appointment, status: string) {
    setError(''); setNotice('');
    try { await api(`/appointments/${a.id}/status`, { method: 'PATCH', body: JSON.stringify({ status, version: a.version }) }); await load(); }
    catch (e) { setError(e instanceof ApiError && e.status === 409 ? 'This appointment changed elsewhere. Refresh the queue and try again.' : e instanceof Error ? e.message : 'Could not update appointment'); }
  }
  async function cancelDay() {
    if (!window.confirm('Cancel all of today’s remaining appointments and notify patients?')) return;
    setBusy(true); setError(''); setNotice('');
    try { const result = await api<{ affectedCount: number }>('/appointments/doctor/cancel-day', { method: 'POST' }); setNotice(`${result.affectedCount} appointment(s) marked for rescheduling.`); await load(); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not cancel schedule'); }
    finally { setBusy(false); }
  }
  return <PageShell title="Doctor dashboard" action={<button disabled={busy} onClick={() => void cancelDay()} className="rounded-lg border border-red-200 bg-white px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Emergency: Cancel today’s schedule</button>}>
    {error && <p role="alert" className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-800">{error}</p>}{notice && <p className="mb-4 rounded-lg bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p>}
    <section className="overflow-hidden rounded-2xl border border-blue-100 bg-white shadow-sm"><div className="border-b border-slate-100 px-5 py-4"><h2 className="font-semibold">Today’s queue</h2><p className="mt-1 text-sm text-slate-500">{appointments.length} appointments</p></div>{appointments.length ? <div className="divide-y divide-slate-100">{appointments.map(a => <article key={a.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div className="flex items-center gap-4"><span className="grid h-10 w-10 place-items-center rounded-full bg-blue-50 font-bold text-blue-800">{a.queueNumber}</span><div><p className="font-semibold">{a.patient?.fullName ?? 'Patient'}</p><p className="text-sm text-slate-500">{time(a.slot.startTime)} · {a.status.replaceAll('_', ' ')}</p></div></div><div className="flex gap-2">{a.status === 'BOOKED' || a.status === 'CHECKED_IN' ? <button onClick={() => void update(a, 'IN_PROGRESS')} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-800">Start consultation</button> : null}{a.status === 'IN_PROGRESS' && <button onClick={() => void update(a, 'COMPLETED')} className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-50">Complete</button>}</div></article>)}</div> : <p className="p-5 text-sm text-slate-500">No appointments in your queue.</p>}</section>
  </PageShell>;
}
