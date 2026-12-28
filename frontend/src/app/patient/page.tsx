'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageShell } from '@/components/navbar';
import { api, apiUrl, type Appointment, type User } from '@/lib/api';

type Branch = { id: string; name: string; address: string };
type Doctor = { id: string; branchId: string; specialization: string; user: { fullName: string } };
type Slot = { id: string; doctorId: string; startTime: string; endTime: string; isAvailable: boolean };
type Notification = { id: string; message: string; createdAt: string };
type Queue = { nowServing: number | null };
const dateTime = (value: string) => new Date(value).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });

export default function PatientPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]); const [doctors, setDoctors] = useState<Doctor[]>([]); const [slots, setSlots] = useState<Slot[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]); const [notifications, setNotifications] = useState<Notification[]>([]);
  const [branchId, setBranchId] = useState(''); const [doctorId, setDoctorId] = useState(''); const [selectedSlot, setSelectedSlot] = useState(''); const [nowServing, setNowServing] = useState<Record<string, number | null>>({});
  const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);

  const loadAppointments = useCallback(async () => setAppointments(await api<Appointment[]>('/appointments/my')), []);
  useEffect(() => {
    if (!localStorage.getItem('careflow_token')) { router.replace('/login'); return; }
    void Promise.all([
      api<Branch[]>('/branches').then(setBranches), loadAppointments(), api<Notification[]>('/notifications').then(setNotifications),
    ]).catch(e => setError(e instanceof Error ? e.message : 'Could not load dashboard'));
  }, [router, loadAppointments]);
  useEffect(() => {
    setDoctorId(''); setSlots([]); setSelectedSlot('');
    if (branchId) void api<Doctor[]>(`/doctors?branchId=${encodeURIComponent(branchId)}`).then(setDoctors).catch(e => setError(e.message)); else setDoctors([]);
  }, [branchId]);
  useEffect(() => {
    setSlots([]); setSelectedSlot('');
    if (doctorId) void api<Slot[]>(`/slots?doctorId=${encodeURIComponent(doctorId)}`).then(setSlots).catch(e => setError(e.message));
  }, [doctorId]);
  useEffect(() => {
    const doctorIds = [...new Set(appointments.map(a => a.slot.doctorId))];
    const sources = doctorIds.map(id => {
      const source = new EventSource(`${apiUrl}/appointments/queue/stream/${id}`);
      source.onmessage = event => { try { const queue = JSON.parse(event.data) as Queue; setNowServing(current => ({ ...current, [id]: queue.nowServing })); } catch { /* Ignore malformed queue events. */ } };
      return source;
    });
    return () => sources.forEach(source => source.close());
  }, [appointments]);

  async function book() {
    if (!selectedSlot) return;
    setError(''); setMessage(''); setBusy(true);
    try {
      await api('/appointments', { method: 'POST', body: JSON.stringify({ slotId: selectedSlot }) });
      setMessage('Appointment booked.'); setSelectedSlot('');
      const nextSlots = await api<Slot[]>(`/slots?doctorId=${encodeURIComponent(doctorId)}`); setSlots(nextSlots);
      await loadAppointments();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not book appointment'); }
    finally { setBusy(false); }
  }

  return <PageShell title="Patient dashboard"><div className="grid gap-5 lg:grid-cols-[1.15fr_.85fr]">
    <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Book an appointment</h2><div className="mt-4 grid gap-3 sm:grid-cols-2">
      <label className="text-sm font-medium text-slate-600">Branch<select value={branchId} onChange={e => setBranchId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5"><option value="">Choose a branch</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
      <label className="text-sm font-medium text-slate-600">Doctor<select disabled={!branchId} value={doctorId} onChange={e => setDoctorId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5"><option value="">Choose a doctor</option>{doctors.map(d => <option key={d.id} value={d.id}>{d.user.fullName} · {d.specialization}</option>)}</select></label>
    </div>
    {doctorId && <><p className="mt-4 text-sm font-medium text-slate-600">Available times</p><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">{slots.filter(s => s.isAvailable).map(s => <button key={s.id} onClick={() => setSelectedSlot(s.id)} className={`rounded-lg border px-3 py-3 text-sm ${selectedSlot === s.id ? 'border-blue-600 bg-blue-50 text-blue-800' : 'border-slate-200 hover:border-blue-300'}`}>{new Date(s.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</button>)}</div>{slots.filter(s => s.isAvailable).length === 0 && <p className="mt-3 text-sm text-slate-500">No available times for this doctor.</p>}<button disabled={!selectedSlot || busy} onClick={() => void book()} className="mt-4 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? 'Booking…' : 'Book appointment'}</button></>}
    {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}{error.toLowerCase().includes('conflict') || error.toLowerCase().includes('booked') ? ' Please choose another time.' : ''}</p>}{message && <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{message}</p>}</section>
    <section className="rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">Notifications</h2>{notifications.length ? <ul className="mt-3 divide-y divide-slate-100">{notifications.map(n => <li key={n.id} className="py-3"><p className="text-sm">{n.message}</p><p className="mt-1 text-xs text-slate-400">{dateTime(n.createdAt)}</p></li>)}</ul> : <p className="mt-3 text-sm text-slate-500">You’re all caught up.</p>}</section>
  </div>
  <section className="mt-5 rounded-2xl border border-blue-100 bg-white p-5 shadow-sm"><h2 className="text-lg font-semibold">My appointments &amp; live queue</h2>{appointments.length ? <div className="mt-3 grid gap-3 md:grid-cols-2">{appointments.map(a => <article key={a.id} className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"><div className="flex items-start justify-between gap-2"><div><p className="font-semibold">{a.slot.doctor?.user?.fullName ?? 'Doctor'}</p><p className="mt-1 text-sm text-slate-500">{a.slot.branch?.name ?? ''}</p></div><span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-800">{a.status.replaceAll('_', ' ')}</span></div><p className="mt-3 text-sm text-slate-600">{dateTime(a.slot.startTime)}</p><p className="mt-2 text-sm text-slate-600">Queue #{a.queueNumber} <span className="mx-1 text-slate-300">·</span> Now serving <strong>{nowServing[a.slot.doctorId] ?? '—'}</strong></p></article>)}</div> : <p className="mt-3 text-sm text-slate-500">No appointments yet.</p>}</section>
  </PageShell>;
}
