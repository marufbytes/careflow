'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Building2, CalendarDays } from 'lucide-react';
import { PageShell } from '@/components/navbar';
import { StatCard, StatusPill } from '@/components/dashboard-ui';
import { api, apiUrl, formatDateTime, type Appointment } from '@/lib/api';

type Branch = { id: string; name: string; address: string };
type Doctor = {
  id: string;
  branchId: string;
  specialization: string;
  roomNumber?: string | null;
  scheduleStartTime?: string | null;
  scheduleEndTime?: string | null;
  user: { fullName: string };
};
type Slot = { id: string; doctorId: string; startTime: string; endTime: string; isAvailable: boolean; isBooked?: boolean; isCancelled?: boolean };
type Queue = { nowServing: number | null };

export default function PatientPage() {
  const router = useRouter();
  const [branches, setBranches] = useState<Branch[]>([]); const [doctors, setDoctors] = useState<Doctor[]>([]); const [slots, setSlots] = useState<Slot[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [branchId, setBranchId] = useState(''); const [doctorId, setDoctorId] = useState(''); const [selectedSlot, setSelectedSlot] = useState(''); const [nowServing, setNowServing] = useState<Record<string, number | null>>({});
  const [message, setMessage] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const [reschedulingAppointment, setReschedulingAppointment] = useState<Appointment | null>(null);
  const [rescheduleSlots, setRescheduleSlots] = useState<Slot[]>([]);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [selectedRescheduleSlot, setSelectedRescheduleSlot] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');

  const loadAppointments = useCallback(async () => setAppointments(await api<Appointment[]>('/appointments/my')), []);
  useEffect(() => {
    if (!localStorage.getItem('careflow_token')) { router.replace('/login'); return; }
    void Promise.all([
      api<Branch[]>('/branches').then(setBranches), loadAppointments(),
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
      let initialized = false;
      const source = new EventSource(`${apiUrl}/appointments/queue/stream/${id}`);
      source.onmessage = event => {
        try {
          const queue = JSON.parse(event.data) as Queue;
          setNowServing(current => ({ ...current, [id]: queue.nowServing }));
          if (initialized) {
            void loadAppointments().catch(() => {});
            window.dispatchEvent(new Event('careflow:notifications-updated'));
          }
          initialized = true;
        } catch { /* Ignore malformed queue events. */ }
      };
      return source;
    });
    return () => sources.forEach(source => source.close());
  }, [appointments, loadAppointments]);

  async function book() {
    if (!selectedSlot) return;
    setError(''); setMessage(''); setBusy(true);
    try {
      await api('/appointments', { method: 'POST', body: JSON.stringify({ slotId: selectedSlot }) });
      setMessage('Appointment booked.'); setSelectedSlot('');
      try {
        const nextSlots = await api<Slot[]>(`/slots?doctorId=${encodeURIComponent(doctorId)}`);
        setSlots(nextSlots);
      } catch {
        setError('Appointment booked, but the available times could not refresh. Please reload this page.');
      }
      await loadAppointments();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not book appointment'); }
    finally { setBusy(false); }
  }

  async function openReschedule(appointment: Appointment) {
    setReschedulingAppointment(appointment);
    setSelectedRescheduleSlot('');
    setRescheduleError('');
    const today = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(new Date());
    const [year, month, day] = today.split('-').map(Number);
    const tomorrow = new Date(Date.UTC(year, month - 1, day + 1)).toISOString().slice(0, 10);
    setRescheduleDate(new Date(`${tomorrow}T00:00:00+06:00`).toLocaleDateString('en-GB', {
      timeZone: 'Asia/Dhaka', day: '2-digit', month: 'short', year: 'numeric',
    }));
    try {
      const doctorSlots = await api<Slot[]>(
        `/doctors/${encodeURIComponent(appointment.slot.doctorId)}/slots?date=${tomorrow}`,
      );
      setRescheduleSlots(doctorSlots);
    } catch (e) {
      setRescheduleError(e instanceof Error ? e.message : 'Could not load available times.');
    }
  }

  async function cancelAppointment(appointment: Appointment) {
    if (!window.confirm('Cancel this appointment? The time slot will be released for other patients.')) return;
    setError('');
    setMessage('');
    setBusy(true);
    try {
      await api(`/appointments/${appointment.id}/cancel`, { method: 'PATCH' });
      setMessage('Appointment cancelled.');
      await loadAppointments();
      if (doctorId) {
        const nextSlots = await api<Slot[]>(`/slots?doctorId=${encodeURIComponent(doctorId)}`);
        setSlots(nextSlots);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not cancel appointment.');
    } finally {
      setBusy(false);
    }
  }

  async function submitReschedule() {
    if (!reschedulingAppointment || !selectedRescheduleSlot) return;
    setBusy(true);
    setRescheduleError('');
    try {
      await api(`/appointments/${reschedulingAppointment.id}/reschedule`, {
        method: 'PATCH',
        body: JSON.stringify({ newTimeSlotId: selectedRescheduleSlot }),
      });
      setReschedulingAppointment(null);
      setMessage('Appointment rescheduled.');
      await loadAppointments();
    } catch (e) {
      setRescheduleError(e instanceof Error ? e.message : 'Could not reschedule appointment.');
    } finally {
      setBusy(false);
    }
  }

  const activeAppointments = appointments.filter(a => ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status)).length;
  const servingNow = Object.values(nowServing).find(value => value !== null && value !== undefined) ?? '—';
  const selectedDoctor = doctors.find(d => d.id === doctorId);

  return <PageShell
    title="Patient dashboard"
    subtitle="Book an appointment at any Dhaka branch and follow your live queue in real time."
    theme="patient"
  >
    <div className="mb-5 grid gap-3 sm:grid-cols-3">
      <StatCard label="Active appointments" value={activeAppointments} hint="Visits in your care journey" icon={CalendarDays} tone="blue" />
      <StatCard label="Now serving" value={servingNow} hint="Live across your doctors’ queues" icon={Activity} tone="violet" />
      <StatCard label="Care branches" value={branches.length} hint="Available Dhaka locations" icon={Building2} tone="teal" />
    </div>
    <section className="rounded-2xl border border-indigo-100/80 bg-white/95 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">Book an appointment</h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Branch<select value={branchId} onChange={e => setBranchId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100 dark:border-slate-700 dark:focus:ring-blue-900/40"><option value="">Choose a branch</option>{branches.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}</select></label>
        <label className="text-sm font-medium text-slate-600 dark:text-slate-300">Doctor<select disabled={!branchId} value={doctorId} onChange={e => setDoctorId(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-400 focus:ring-4 focus:ring-blue-100 disabled:opacity-60 dark:border-slate-700 dark:focus:ring-blue-900/40"><option value="">Choose a doctor</option>{doctors.map(d => <option key={d.id} value={d.id}>{d.user.fullName} · {d.specialization}{d.roomNumber ? ` · ${d.roomNumber}` : ''}{d.scheduleStartTime && d.scheduleEndTime ? ` · ${d.scheduleStartTime} - ${d.scheduleEndTime}` : ''}</option>)}</select></label>
      </div>
      {selectedDoctor && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/60 px-3.5 py-2.5 text-xs text-slate-700 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-slate-200">
          <span className="font-semibold text-blue-800 dark:text-blue-300">{selectedDoctor.user.fullName}</span>
          <span>· {selectedDoctor.specialization}</span>
          {selectedDoctor.roomNumber && <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700">{selectedDoctor.roomNumber}</span>}
          {selectedDoctor.scheduleStartTime && selectedDoctor.scheduleEndTime && <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold text-teal-700 ring-1 ring-teal-200/80 dark:bg-slate-800 dark:text-teal-300 dark:ring-slate-700">{selectedDoctor.scheduleStartTime} - {selectedDoctor.scheduleEndTime}</span>}
        </div>
      )}
      {doctorId && <>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">Time slots</p>
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Available</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-rose-300 dark:bg-rose-700" />Booked</span>
          </div>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
          {slots.map(s => {
            const isSelected = selectedSlot === s.id;
            const isBooked = s.isBooked ?? !s.isAvailable;
            const isUnavailable = isBooked || s.isCancelled;
            if (isUnavailable) {
              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={isBooked || s.isCancelled}
                  aria-label={`${formatDateTime(s.startTime)} — ${s.isCancelled ? 'Unavailable' : 'Booked'}`}
                  className="cursor-not-allowed rounded-xl border border-rose-200/70 bg-rose-50/50 px-3 py-3 text-sm text-rose-500 opacity-60 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300"
                >
                  <span className="block">{formatDateTime(s.startTime)}</span>
                  <span className="mt-1 block text-[10px] font-bold uppercase tracking-wide">{s.isCancelled ? 'Unavailable' : 'Booked'}</span>
                </button>
              );
            }
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSlot(s.id)}
                className={`rounded-xl border px-3 py-3 text-sm font-medium transition-all duration-150 active:scale-[0.98] ${
                  isSelected
                    ? 'border-transparent bg-gradient-to-r from-blue-600 to-teal-500 text-white shadow-md shadow-blue-500/25 ring-2 ring-blue-300/60'
                    : 'border-emerald-200 bg-emerald-50/70 text-emerald-900 hover:-translate-y-0.5 hover:border-teal-400 hover:bg-teal-50 hover:shadow-md dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:border-teal-500/70 dark:hover:bg-teal-950/60'
                }`}
              >
                {formatDateTime(s.startTime)}
              </button>
            );
          })}
        </div>
        {slots.filter(s => (s.isBooked ?? !s.isAvailable) || s.isCancelled).length === slots.length && <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No available times for this doctor.</p>}
        <button
          disabled={!selectedSlot || busy}
          onClick={() => void book()}
          className="mt-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-50"
        >
          {busy ? 'Booking…' : 'Book appointment'}
        </button>
      </>}
      {error && <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
      {message && <p className="mt-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">{message}</p>}
    </section>
    <section className="mt-5 rounded-2xl border border-indigo-100/80 bg-white/95 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold tracking-tight text-slate-900 dark:text-white">My appointments &amp; live queue</h2>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-700 dark:bg-teal-950/60 dark:text-teal-300"><span className="h-1.5 w-1.5 rounded-full bg-teal-500" />Updates automatically</span>
      </div>
      {appointments.length ? <div className="mt-3 max-h-96 overflow-y-auto pr-1"><div className="grid gap-3 md:grid-cols-2">{appointments.map(a => (
        <article key={a.id} className="rounded-xl border border-indigo-100/80 bg-gradient-to-br from-white to-indigo-50/30 p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md dark:border-slate-700/80 dark:from-slate-800/80 dark:to-slate-900/80">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-semibold text-slate-800 dark:text-white">{a.slot.doctor?.user?.fullName ?? 'Doctor'}</p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{a.slot.branch?.name ?? ''}</p>
            </div>
            <StatusPill status={a.status} />
          </div>
          <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{formatDateTime(a.slot.startTime)}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
            Queue <strong className="text-indigo-700 dark:text-indigo-300">#{a.queueNumber}</strong>
            <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
            Now serving <strong className="text-teal-600 dark:text-teal-300">{nowServing[a.slot.doctorId] ?? '—'}</strong>
          </p>
          {a.status === 'BOOKED' && <button type="button" disabled={busy} onClick={() => void cancelAppointment(a)} className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70">Cancel</button>}
          {a.status === 'RESCHEDULE_REQUIRED' && <button type="button" onClick={() => void openReschedule(a)} className="mt-3 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-blue-700">Reschedule</button>}
        </article>
      ))}</div></div> : <div className="mt-3 rounded-xl border border-indigo-100/70 bg-indigo-50/40 px-4 py-8 text-center dark:border-slate-800 dark:bg-slate-800/40"><CalendarDays className="mx-auto text-indigo-400" size={24} /><p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">No appointments yet</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Choose a branch and time to book your first visit.</p></div>}
    </section>
    {reschedulingAppointment && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-labelledby="reschedule-title">
      <section className="w-full max-w-2xl overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between border-b border-indigo-100 bg-indigo-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/60">
          <div>
            <h2 id="reschedule-title" className="text-lg font-semibold text-slate-900 dark:text-white">Reschedule Appointment</h2>
            <p className="mt-1 text-sm font-medium text-slate-700 dark:text-slate-200">{reschedulingAppointment.slot.doctor?.user?.fullName ?? 'Doctor'} · {reschedulingAppointment.slot.doctor?.specialization ?? ''}</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{reschedulingAppointment.slot.branch?.name ?? 'CareFlow branch'}{reschedulingAppointment.slot.doctor?.roomNumber ? ` · ${reschedulingAppointment.slot.doctor.roomNumber}` : ''} · {rescheduleDate}</p>
          </div>
          <button type="button" onClick={() => setReschedulingAppointment(null)} className="rounded-lg px-2 py-1 text-sm font-medium text-slate-500 hover:bg-white dark:hover:bg-slate-700">Close</button>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-5">
          {rescheduleSlots.length ? <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">{rescheduleSlots.map(slot => {
            const selected = selectedRescheduleSlot === slot.id;
            const booked = slot.isBooked ?? !slot.isAvailable;
            const unavailable = booked || slot.isCancelled;
            return <button key={slot.id} type="button" disabled={booked || slot.isCancelled} onClick={() => setSelectedRescheduleSlot(slot.id)} className={`rounded-xl border p-3 text-left text-sm transition ${unavailable ? 'cursor-not-allowed border-rose-200 bg-rose-50 text-rose-500 opacity-60 dark:border-rose-900/40 dark:bg-rose-950/20 dark:text-rose-300' : selected ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-200 dark:bg-indigo-950/40' : 'border-emerald-200 bg-emerald-50/70 text-slate-700 hover:border-indigo-300 dark:border-emerald-800/60 dark:bg-emerald-950/30 dark:text-slate-200'}`}>
              <span className="block font-semibold">{formatDateTime(slot.startTime)}</span>
              {unavailable && <span className="mt-1 block text-[10px] font-bold uppercase tracking-wide">{slot.isCancelled ? 'Unavailable' : 'Booked'}</span>}
            </button>;
          })}</div> : <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">No slots are available for this doctor tomorrow.</p>}
          {rescheduleError && <p role="alert" className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{rescheduleError}</p>}
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setReschedulingAppointment(null)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button>
            <button type="button" disabled={!selectedRescheduleSlot || busy} onClick={() => void submitReschedule()} className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50">{busy ? 'Saving…' : 'Confirm reschedule'}</button>
          </div>
        </div>
      </section>
    </div>}
  </PageShell>;
}
