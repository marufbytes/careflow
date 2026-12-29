'use client';

import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Activity, Building2, CalendarCheck, CalendarClock, Clock, DoorOpen, Users, X } from 'lucide-react';
import { PageShell } from '@/components/navbar';
import { StatCard, StatusPill } from '@/components/dashboard-ui';
import { api, ApiError, formatTime, type Appointment, type DoctorProfile } from '@/lib/api';

type Branch = { id: string; name: string; address: string };

export default function DoctorPage() {
  const router = useRouter();
  const [doctor, setDoctor] = useState<DoctorProfile | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [branchId, setBranchId] = useState('');
  const [specialization, setSpecialization] = useState('');
  const [scheduleStartTime, setScheduleStartTime] = useState('09:00');
  const [scheduleEndTime, setScheduleEndTime] = useState('13:00');
  const [roomNumber, setRoomNumber] = useState('');
  const [branchModalOpen, setBranchModalOpen] = useState(false);
  const [duration, setDuration] = useState(15);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const profileLoaded = useRef(false);
  const refreshInProgress = useRef(false);

  const loadDashboard = useCallback(async () => {
    const [profile, branchRows] = await Promise.all([
      api<DoctorProfile>('/doctors/me'),
      api<Branch[]>('/branches'),
    ]);
    setDoctor(profile);
    if (!profileLoaded.current) {
      setDuration(profile.slotDurationMinutes);
      profileLoaded.current = true;
    }
    setBranches(branchRows);
    if (profile.approvalStatus === 'APPROVED') {
      const rows = await api<Appointment[]>('/appointments');
      rows.sort((a, b) => a.queueNumber - b.queueNumber);
      setAppointments(rows);
    } else {
      setAppointments([]);
    }
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('careflow_token')) { router.replace('/login'); return; }
    const refresh = async () => {
      if (refreshInProgress.current) return;
      refreshInProgress.current = true;
      try {
        await loadDashboard();
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Could not refresh dashboard');
      } finally {
        refreshInProgress.current = false;
      }
    };
    void refresh();
    const timer = window.setInterval(() => {
      void refresh();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [router, loadDashboard]);

  async function updateStatus(appointment: Appointment, status: string) {
    setError(''); setNotice('');
    try {
      await api(`/appointments/${appointment.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, version: appointment.version }),
      });
      await loadDashboard();
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409
        ? 'This appointment changed elsewhere. Refresh the queue and try again.'
        : e instanceof Error ? e.message : 'Could not update appointment');
    }
  }

  async function requestBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!branchId) return;
    setError(''); setNotice(''); setBusy(true);
    try {
      const updated = await api<DoctorProfile>('/doctors/join-request', {
        method: 'POST',
        body: JSON.stringify({ branchId, specialization: specialization.trim(), roomNumber: roomNumber.trim() || undefined, scheduleStartTime, scheduleEndTime }),
      });
      setDoctor(updated);
      setBranchModalOpen(false);
      setNotice('Your schedule and room request was sent to the owner.');
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not submit branch request'); }
    finally { setBusy(false); }
  }

  async function saveDuration() {
    setError(''); setNotice(''); setBusy(true);
    try {
      const updated = await api<DoctorProfile>('/doctors/me/slot-duration', {
        method: 'PATCH', body: JSON.stringify({ slotDurationMinutes: duration }),
      });
      setDoctor(updated); setDuration(updated.slotDurationMinutes); setNotice('Slot duration saved. Upcoming available times were refreshed.');
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not update slot duration'); }
    finally { setBusy(false); }
  }

  async function cancelDoctorRequest() {
    if (!window.confirm('Cancel this schedule, room, or branch request?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      await api('/doctors/me/join-request/cancel', { method: 'PATCH' });
      setNotice('Your request was cancelled. Your current approved schedule is unchanged.');
      await loadDashboard();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not cancel request');
    } finally {
      setBusy(false);
    }
  }

  function openRequestModal() {
    if (!doctor) return;
    setBranchId(doctor.requestedBranchId ?? doctor.branchId ?? '');
    setSpecialization(doctor.specialization ?? '');
    setScheduleStartTime(doctor.requestedScheduleStartTime ?? doctor.scheduleStartTime ?? '09:00');
    setScheduleEndTime(doctor.requestedScheduleEndTime ?? doctor.scheduleEndTime ?? '13:00');
    setRoomNumber(doctor.requestedRoomNumber ?? doctor.roomNumber ?? '');
    setBranchModalOpen(true);
  }

  async function cancelDay() {
    if (!window.confirm('Cancel all of today’s remaining appointments and notify patients?')) return;
    setBusy(true); setError(''); setNotice('');
    try {
      const result = await api<{ affectedCount: number }>('/appointments/doctor/cancel-day', { method: 'POST' });
      setNotice(`${result.affectedCount} appointment(s) marked for rescheduling.`);
      await loadDashboard();
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not cancel schedule'); }
    finally { setBusy(false); }
  }

  const active = appointments.filter(a => ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(a.status)).length;
  const current = appointments.find(a => a.status === 'IN_PROGRESS');
  const nowServing = current ?? appointments.find(a => ['BOOKED', 'CHECKED_IN'].includes(a.status));
  const waiting = appointments.filter(a => ['BOOKED', 'CHECKED_IN'].includes(a.status)).length;
  const hasOpenRequest = doctor?.approvalStatus === 'PENDING' || doctor?.approvalStatus === 'CHANGES_REQUESTED';
  const displayBranch = hasOpenRequest ? doctor?.requestedBranch ?? doctor?.branch : doctor?.branch;
  const displayRoom = hasOpenRequest ? doctor?.requestedRoomNumber ?? doctor?.roomNumber : doctor?.roomNumber;
  const displayStart = hasOpenRequest ? doctor?.requestedScheduleStartTime ?? doctor?.scheduleStartTime : doctor?.scheduleStartTime;
  const displayEnd = hasOpenRequest ? doctor?.requestedScheduleEndTime ?? doctor?.scheduleEndTime : doctor?.scheduleEndTime;
  const statusMessage = doctor?.approvalStatus === 'CHANGES_REQUESTED'
    ? 'The owner requested a different branch, room, or working time. Update your request and resubmit.'
    : doctor?.approvalStatus === 'PENDING'
      ? 'Your request is waiting for owner approval.'
      : !doctor?.branchId
    ? 'Welcome! Request to join a branch with your specialization and working hours to start seeing patients.'
    : doctor.approvalStatus === 'APPROVED'
      ? 'Your account is approved. You can manage today’s queue or request a branch transfer anytime.'
      : doctor.approvalStatus === 'REJECTED'
        ? 'Your last request was not approved. Choose a branch to submit a new request.'
        : 'Your branch request is waiting for owner approval. You can update your requested branch anytime.';

  return <PageShell
    title="Doctor dashboard"
    subtitle="Manage your live patient queue, consultation slot length, and branch assignment."
    theme="doctor"
    action={doctor?.approvalStatus === 'APPROVED' ? (
      <button
        disabled={busy}
        onClick={() => void cancelDay()}
        className="rounded-xl border border-rose-200/80 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 shadow-md transition hover:bg-rose-50 active:scale-[0.98] disabled:opacity-50"
      >
        Emergency: Cancel today’s schedule
      </button>
    ) : undefined}
  >
    {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
    {notice && <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">{notice}</p>}

    {doctor && (
      <section className={`mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-5 shadow-sm transition hover:shadow-md ${
        doctor.approvalStatus === 'REJECTED'
          ? 'border-rose-200 bg-gradient-to-r from-rose-50/90 to-white dark:border-rose-800/60 dark:from-rose-950/40 dark:to-slate-900/80'
          : doctor.approvalStatus === 'PENDING' || doctor.approvalStatus === 'CHANGES_REQUESTED'
            ? 'border-amber-200 bg-gradient-to-r from-amber-50/90 to-white dark:border-amber-800/60 dark:from-amber-950/35 dark:to-slate-900/80'
            : 'border-teal-200/80 bg-gradient-to-r from-teal-50/70 via-white to-white dark:border-teal-800/50 dark:from-teal-950/35 dark:via-slate-900/80 dark:to-slate-900/80'
      }`}>
        <div className="flex items-start gap-3">
          <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-white shadow-md ${
            doctor.approvalStatus === 'REJECTED'
              ? 'bg-rose-500 shadow-rose-500/25'
              : doctor.approvalStatus === 'PENDING' || doctor.approvalStatus === 'CHANGES_REQUESTED'
                ? 'bg-amber-500 shadow-amber-500/25'
                : 'bg-teal-600 shadow-teal-500/25'
          }`}>
            <Building2 size={18} />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-slate-900 dark:text-white">
                {displayBranch?.name ?? 'No branch assigned'}
              </h2>
              <StatusPill status={doctor.approvalStatus} />
              {doctor.specialization && (
                <span className="rounded-full bg-teal-100/80 px-2.5 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">
                  {doctor.specialization}
                </span>
              )}
              {displayRoom && (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <DoorOpen size={12} />
                  {displayRoom}
                </span>
              )}
              {displayStart && displayEnd && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Clock size={12} />
                  {displayStart} - {displayEnd}
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{statusMessage}</p>
            {doctor.approvalStatus === 'CHANGES_REQUESTED' && doctor.ownerRequestNote && (
              <p className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">Owner note: {doctor.ownerRequestNote}</p>
            )}
            {displayBranch?.address && (
              <p className="mt-0.5 text-xs text-slate-400">{displayBranch.address}</p>
            )}
          </div>
        </div>
        {hasOpenRequest ? <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={openRequestModal} className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-indigo-700 hover:to-blue-700 disabled:opacity-50">Change Time &amp; Resubmit</button>
          <button type="button" disabled={busy} onClick={() => void cancelDoctorRequest()} className="rounded-xl border border-rose-200 bg-white px-4 py-2.5 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50 dark:border-rose-900/60 dark:bg-slate-900 dark:text-rose-300">Cancel Request</button>
        </div> : <button type="button" onClick={openRequestModal} className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-white px-4 py-2.5 text-sm font-semibold text-teal-700 shadow-xs transition hover:border-teal-400 hover:bg-teal-50 active:scale-[0.98] dark:border-teal-700/60 dark:bg-slate-800 dark:text-teal-300 dark:hover:bg-teal-950/50"><Building2 size={15} />Request Schedule / Room Change</button>}
      </section>
    )}

    {doctor?.approvalStatus === 'APPROVED' && <>
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Active appointments" value={active} hint="Patients in today’s queue" icon={CalendarCheck} tone="teal" />
        <StatCard label="Now serving" value={nowServing ? `#${nowServing.queueNumber}` : '—'} hint={nowServing?.patient?.fullName ?? 'No patients waiting'} icon={Activity} tone="violet" />
        <StatCard label="Waiting" value={waiting} hint="Booked or checked in" icon={Users} tone="amber" />
      </div>
      <section className="mb-5 flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-indigo-100/80 bg-white/95 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div>
          <h2 className="font-semibold text-slate-900 dark:text-white">Slot duration</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Consultation length · current slots for today update when saved.</p>
        </div>
        <div className="flex gap-2">
          <select value={duration} onChange={e => setDuration(Number(e.target.value))} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-slate-700 dark:focus:ring-teal-900/40">
            <option value={10}>10 minutes</option>
            <option value={15}>15 minutes</option>
            <option value={20}>20 minutes</option>
            <option value={30}>30 minutes</option>
            <option value={45}>45 minutes</option>
            <option value={60}>60 minutes</option>
          </select>
          <button
            disabled={busy || duration === doctor.slotDurationMinutes}
            onClick={() => void saveDuration()}
            className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-50"
          >
            Save
          </button>
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/95 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="border-b border-indigo-100/80 bg-indigo-50/50 px-5 py-4 dark:border-slate-800 dark:bg-slate-800/60">
          <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Today’s queue</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{appointments.length} appointments</p>
        </div>
        {appointments.length ? <div className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">{appointments.map(appointment => (
          <article key={appointment.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 transition hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30">
            <div className="flex items-center gap-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 font-bold text-white shadow-sm">{appointment.queueNumber}</span>
              <div>
                <p className="font-semibold text-slate-800 dark:text-white">{appointment.patient?.fullName ?? 'Patient'}{appointment.patient?.age != null && <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">{appointment.patient.age} years</span>}</p>
                <p className="mt-1 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400"><span>{formatTime(appointment.slot.startTime)}</span><StatusPill status={appointment.status} /></p>
              </div>
            </div>
            <div className="flex gap-2">
              {['BOOKED', 'CHECKED_IN', 'IN_PROGRESS'].includes(appointment.status) && (
                <button
                  onClick={() => void updateStatus(appointment, 'COMPLETED')}
                  className="rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2 text-sm font-semibold text-white shadow-md shadow-emerald-500/20 transition hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98]"
                >
                  Complete
                </button>
              )}
            </div>
          </article>
        ))}</div> : <div className="px-5 py-12 text-center"><CalendarCheck className="mx-auto text-teal-400" size={26} /><p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">Your queue is clear</p><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">New appointments will appear here.</p></div>}
      </section>
    </>}

    {branchModalOpen && (
      <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="branch-request-title">
        <section className="w-full max-w-md overflow-hidden rounded-2xl border border-teal-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-start justify-between bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-4 text-white">
            <div>
              <h2 id="branch-request-title" className="text-lg font-semibold">
                Change Schedule / Room Request
              </h2>
              <p className="mt-0.5 text-xs text-teal-100">
                Request a branch, preferred room, or working hours. The owner reviews and approves every change.
              </p>
            </div>
            <button type="button" onClick={() => setBranchModalOpen(false)} aria-label="Close dialog" className="grid h-8 w-8 place-items-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white">
              <X size={17} />
            </button>
          </div>
          <form onSubmit={event => void requestBranch(event)} className="space-y-4 p-5">
            <Link
              href="/schedules"
              target="_blank"
              className="flex items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-sm font-semibold text-teal-800 transition hover:border-teal-400 hover:bg-teal-100/70 dark:border-teal-800/60 dark:bg-teal-950/40 dark:text-teal-300 dark:hover:bg-teal-950/70"
            >
              <span className="inline-flex items-center gap-2"><CalendarClock size={16} />Check available schedules &amp; rooms</span>
              <span aria-hidden="true">↗</span>
            </Link>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Specialization
              <input
                required
                value={specialization}
                onChange={e => setSpecialization(e.target.value)}
                placeholder="e.g. Cardiology"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-slate-700 dark:focus:ring-teal-900/40"
              />
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Branch
              <select
                required
                value={branchId}
                onChange={e => setBranchId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-slate-700 dark:focus:ring-teal-900/40"
              >
                <option value="">Select a branch</option>
                {branches.map(branch => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
              Preferred room <span className="font-normal text-slate-400">(optional)</span>
              <input
                value={roomNumber}
                onChange={e => setRoomNumber(e.target.value)}
                placeholder="e.g. Room 101"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-slate-700 dark:focus:ring-teal-900/40"
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                Start time
                <input
                  required
                  type="time"
                  value={scheduleStartTime}
                  onChange={e => setScheduleStartTime(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-slate-700 dark:focus:ring-teal-900/40"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">
                End time
                <input
                  required
                  type="time"
                  value={scheduleEndTime}
                  onChange={e => setScheduleEndTime(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-teal-400 focus:ring-4 focus:ring-teal-100 dark:border-slate-700 dark:focus:ring-teal-900/40"
                />
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBranchModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busy || !branchId}
                className="rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-50"
              >
                {busy ? 'Sending…' : 'Submit request'}
              </button>
            </div>
          </form>
        </section>
      </div>
    )}
  </PageShell>;
}
