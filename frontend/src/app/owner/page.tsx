'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { Activity, Building2, Check, Plus, Stethoscope, UserRoundPlus, X } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageShell } from '@/components/navbar';
import { StatCard, StatusPill } from '@/components/dashboard-ui';
import { api, ApiError, formatDateTime, type Appointment } from '@/lib/api';

type Audit = {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  oldValue?: { status?: string } | null;
  newValue?: { status?: string } | null;
  createdAt: string;
  actor?: { fullName: string; role: string };
};
type Branch = { id: string; name: string; address: string };
type Doctor = {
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
  approvalStatus: 'PENDING' | 'CHANGES_REQUESTED' | 'APPROVED' | 'REJECTED';
  user: { fullName: string; email: string };
  branch: Branch | null;
  requestedBranch?: Branch | null;
};
type DoctorForm = {
  fullName: string;
  email: string;
  password: string;
  specialization: string;
  branchId: string;
  roomNumber: string;
  scheduleStartTime: string;
  scheduleEndTime: string;
};
type BranchForm = { name: string; address: string };
const emptyForm: DoctorForm = {
  fullName: '',
  email: '',
  password: '',
  specialization: '',
  branchId: '',
  roomNumber: '',
  scheduleStartTime: '09:00',
  scheduleEndTime: '13:00',
};
const emptyBranch: BranchForm = { name: '', address: '' };
const statusOrder = ['BOOKED', 'CHECKED_IN', 'IN_PROGRESS', 'COMPLETED', 'RESCHEDULE_REQUIRED'];
const branchColors = ['#4f46e5', '#0d9488', '#10b981', '#f59e0b', '#8b5cf6', '#06b6d4', '#f43f5e'];
const statusColors: Record<string, string> = {
  BOOKED: '#3b82f6',
  CHECKED_IN: '#f59e0b',
  IN_PROGRESS: '#8b5cf6',
  COMPLETED: '#10b981',
  RESCHEDULE_REQUIRED: '#f43f5e',
};

function ChartTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ name?: string; value?: number; color?: string; payload?: { fill?: string } }>; label?: string }) {
  if (!active || !payload?.length) return null;
  const item = payload[0];
  const dotColor = item.payload?.fill ?? item.color ?? '#4f46e5';
  return (
    <div className="rounded-xl border border-indigo-100 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-md dark:border-slate-700 dark:bg-slate-900/95">
      <p className="font-semibold text-slate-900 dark:text-white">{label}</p>
      <p className="mt-1 flex items-center gap-2 text-slate-600 dark:text-slate-300">
        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: dotColor }} />
        <span>{item.name}:</span>
        <strong className="text-slate-900 dark:text-white">{item.value}</strong>
      </p>
    </div>
  );
}

export default function OwnerPage() {
  const router = useRouter();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [logs, setLogs] = useState<Audit[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [pendingDoctors, setPendingDoctors] = useState<Doctor[]>([]);
  const [error, setError] = useState('');
  const [modal, setModal] = useState<'doctor' | 'branch' | null>(null);
  const [form, setForm] = useState<DoctorForm>(emptyForm);
  const [branchForm, setBranchForm] = useState<BranchForm>(emptyBranch);
  const [formError, setFormError] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [savingDoctor, setSavingDoctor] = useState(false);
  const [roomInputs, setRoomInputs] = useState<Record<string, string>>({});
  const [requestNotes, setRequestNotes] = useState<Record<string, string>>({});
  const [askingDoctorId, setAskingDoctorId] = useState<string | null>(null);
  const [requestErrors, setRequestErrors] = useState<Record<string, string>>({});

  const loadAppointments = useCallback(async () => setAppointments(await api<Appointment[]>('/appointments')), []);
  const loadDirectory = useCallback(async () => {
    const [branchRows, doctorRows, pendingRows] = await Promise.all([
      api<Branch[]>('/branches'), api<Doctor[]>('/doctors'), api<Doctor[]>('/doctors/requests'),
    ]);
    setBranches(branchRows);
    setDoctors(doctorRows);
    setPendingDoctors(pendingRows);
  }, []);
  const loadLogs = useCallback(async () => setLogs(await api<Audit[]>('/audit-logs')), []);

  useEffect(() => {
    if (!localStorage.getItem('careflow_token') || localStorage.getItem('careflow_role') !== 'OWNER') {
      router.replace('/login');
      return;
    }
    void Promise.all([loadAppointments(), loadLogs(), loadDirectory()]).catch(e => setError(e.message));
  }, [router, loadAppointments, loadLogs, loadDirectory]);

  async function checkIn(appointment: Appointment) {
    setError('');
    try {
      await api(`/appointments/${appointment.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'CHECKED_IN', version: appointment.version }),
      });
      await Promise.all([loadAppointments(), loadLogs()]);
    } catch (e) {
      setError(e instanceof ApiError && e.status === 409
        ? 'This appointment changed elsewhere. Refresh and try again.'
        : e instanceof Error ? e.message : 'Could not check in');
    }
  }

  async function createDoctor(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(''); setFormMessage(''); setSavingDoctor(true);
    try {
      await api('/doctors', { method: 'POST', body: JSON.stringify(form) });
      setForm(emptyForm);
      setFormMessage('Doctor added with room, schedule, and today’s slots.');
      setModal(null);
      await Promise.all([loadDirectory(), loadLogs()]);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not add doctor');
    } finally {
      setSavingDoctor(false);
    }
  }

  async function createBranch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setFormError(''); setFormMessage(''); setSavingDoctor(true);
    try {
      await api('/branches', { method: 'POST', body: JSON.stringify(branchForm) });
      setBranchForm(emptyBranch); setModal(null); setFormMessage('Branch created.');
      await Promise.all([loadDirectory(), loadLogs()]);
    } catch (e) { setFormError(e instanceof Error ? e.message : 'Could not create branch'); }
    finally { setSavingDoctor(false); }
  }

  async function reviewDoctor(doctorId: string, status: 'APPROVED' | 'REJECTED') {
    setError('');
    setRequestErrors((prev) => ({ ...prev, [doctorId]: '' }));
    const doctor = pendingDoctors.find((item) => item.id === doctorId);
    const roomNumber = (roomInputs[doctorId] ?? doctor?.requestedRoomNumber ?? doctor?.roomNumber ?? '').trim();
    if (status === 'APPROVED' && !roomNumber) {
      setRequestErrors((prev) => ({
        ...prev,
        [doctorId]: 'Please enter a room number before approving.',
      }));
      return;
    }
    try {
      await api(`/doctors/${doctorId}/approval`, {
        method: 'PATCH',
        body: JSON.stringify(
          status === 'APPROVED'
            ? {
                status,
                roomNumber,
                scheduleStartTime: doctor?.requestedScheduleStartTime ?? doctor?.scheduleStartTime,
                scheduleEndTime: doctor?.requestedScheduleEndTime ?? doctor?.scheduleEndTime,
              }
            : { status },
        ),
      });
      setRoomInputs((prev) => {
        const next = { ...prev };
        delete next[doctorId];
        return next;
      });
      await Promise.all([loadDirectory(), loadLogs()]);
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Could not update doctor request';
      setRequestErrors((prev) => ({ ...prev, [doctorId]: msg }));
      if (e instanceof ApiError && e.status === 409) {
        setRequestNotes((prev) => ({ ...prev, [doctorId]: msg }));
        setAskingDoctorId(doctorId);
      }
    }
  }

  async function requestDoctorChanges(doctorId: string) {
    setRequestErrors((prev) => ({ ...prev, [doctorId]: '' }));
    try {
      await api(`/doctors/${doctorId}/request-changes`, {
        method: 'PATCH',
        body: JSON.stringify({ note: requestNotes[doctorId]?.trim() || undefined }),
      });
      setAskingDoctorId(null);
      await Promise.all([loadDirectory(), loadLogs()]);
    } catch (e) {
      setRequestErrors((prev) => ({
        ...prev,
        [doctorId]: e instanceof Error ? e.message : 'Could not request changes',
      }));
    }
  }

  const branchChart = useMemo(() => branches.map((branch, index) => ({
    branch: branch.name.replace(' Branch', ''),
    doctors: doctors.filter(doctor => doctor.branchId === branch.id).length,
    fill: branchColors[index % branchColors.length],
  })), [branches, doctors]);
  const statusChart = useMemo(() => statusOrder.map(status => ({
    status: status.replaceAll('_', ' '),
    appointments: appointments.filter(appointment => appointment.status === status).length,
    fill: statusColors[status] ?? '#4f46e5',
  })), [appointments]);
  const checkedIn = appointments.filter(appointment => appointment.status === 'CHECKED_IN').length;

  return <PageShell
    title="Owner dashboard"
    subtitle="Oversee branches, doctor approvals, live appointments, and system audit trails."
    theme="owner"
    action={
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => { setModal('branch'); setFormError(''); }}
          className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/15 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-md transition hover:bg-white/25 active:scale-[0.98]"
        >
          <Plus size={16} />Add branch
        </button>
        <button
          onClick={() => { setModal('doctor'); setFormError(''); }}
          className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-indigo-700 shadow-md transition hover:bg-indigo-50 active:scale-[0.98]"
        >
          <Plus size={16} />Add doctor
        </button>
      </div>
    }
  >
    {error && <p role="alert" className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}
    {formMessage && <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">{formMessage}</p>}

    <section className="mb-5 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 to-white p-5 shadow-sm dark:border-amber-500/30 dark:from-amber-950/30 dark:to-slate-900/80">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Pending doctor requests</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Review doctors asking to join CareFlow.</p>
        </div>
        <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-300/60 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/30">{pendingDoctors.length} pending</span>
      </div>
      {pendingDoctors.length ? (
        <div className="max-h-96 overflow-y-auto pr-1">
          <div className="grid gap-3 md:grid-cols-2">
            {pendingDoctors.map(doctor => {
              const waitingForDoctor = doctor.approvalStatus === 'CHANGES_REQUESTED';
              const requestBranch = doctor.requestedBranch ?? doctor.branch;
              const requestStart = doctor.requestedScheduleStartTime ?? doctor.scheduleStartTime;
              const requestEnd = doctor.requestedScheduleEndTime ?? doctor.scheduleEndTime;
              return <article key={doctor.id} className="rounded-xl border border-amber-200/70 bg-white/95 p-4 shadow-xs dark:border-slate-700 dark:bg-slate-900/80">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-slate-800 dark:text-white">{doctor.user.fullName}</p>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{doctor.specialization} · {doctor.user.email}</p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Requested branch: <strong>{requestBranch?.name ?? 'No branch selected'}</strong></p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Requested time: <strong>{requestStart && requestEnd ? `${requestStart} - ${requestEnd}` : 'Not specified'}</strong> · Preferred room: <strong>{doctor.requestedRoomNumber ?? doctor.roomNumber ?? 'Not specified'}</strong></p>
                  </div>
                  {waitingForDoctor
                    ? <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800 ring-1 ring-amber-300 dark:bg-amber-500/20 dark:text-amber-300">Waiting for doctor</span>
                    : <StatusPill status={doctor.approvalStatus} />}
                </div>
                {!waitingForDoctor && <>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <input aria-label={`Room number for ${doctor.user.fullName}`} type="text" placeholder="Room (e.g. Room 101)" value={roomInputs[doctor.id] ?? doctor.requestedRoomNumber ?? doctor.roomNumber ?? ''} onChange={e => setRoomInputs(prev => ({ ...prev, [doctor.id]: e.target.value }))} className="min-w-[140px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" />
                    <button onClick={() => void reviewDoctor(doctor.id, 'APPROVED')} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-emerald-600 to-teal-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:from-emerald-700 hover:to-teal-700"><Check size={14} />Approve</button>
                    <button onClick={() => void reviewDoctor(doctor.id, 'REJECTED')} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"><X size={14} />Reject</button>
                    <button onClick={() => setAskingDoctorId(askingDoctorId === doctor.id ? null : doctor.id)} className="rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-300">Ask for Another Time</button>
                  </div>
                  {askingDoctorId === doctor.id && <div className="mt-3 space-y-2">
                    <textarea aria-label={`Note for ${doctor.user.fullName}`} rows={2} value={requestNotes[doctor.id] ?? ''} onChange={e => setRequestNotes(prev => ({ ...prev, [doctor.id]: e.target.value }))} placeholder="Tell the doctor what needs to change (optional)." className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-400 focus:ring-2 focus:ring-amber-100 dark:border-slate-700 dark:bg-slate-800 dark:focus:ring-amber-900/40" />
                    <button onClick={() => void requestDoctorChanges(doctor.id)} className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700">Send request</button>
                  </div>}
                </>}
                {requestErrors[doctor.id] && <p role="alert" className="mt-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{requestErrors[doctor.id]}</p>}
              </article>;
            })}
          </div>
        </div>
      ) : <p className="rounded-xl border border-amber-100 bg-white/80 px-4 py-5 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">No requests waiting for review.</p>}
    </section>

    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Appointments" value={appointments.length} hint="Across all branches" icon={Stethoscope} tone="indigo" />
      <StatCard label="Checked in" value={checkedIn} hint="Patients ready for care" icon={Activity} tone="green" />
      <StatCard label="Branches" value={branches.length} hint="Care locations" icon={Building2} tone="violet" />
      <StatCard label="Doctors" value={doctors.length} hint="Across all branches" icon={UserRoundPlus} tone="amber" />
    </div>

    <section className="mb-5 grid gap-4 lg:grid-cols-2">
      <article className="rounded-2xl border border-indigo-100/80 bg-white/95 p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Doctors per branch</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Current clinical team by location</p>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={branchChart} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="branch" tick={{ fill: '#64748b', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }} />
              <Bar dataKey="doctors" name="Doctors" radius={[8, 8, 0, 0]} maxBarSize={44}>
                {branchChart.map(row => <Cell key={row.branch} fill={row.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
      <article className="rounded-2xl border border-indigo-100/80 bg-white/95 p-5 shadow-sm transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900/80">
        <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Appointment progress by status</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Appointments across the care journey</p>
        <div className="mt-4 h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={statusChart} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
              <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="status" interval={0} tick={{ fill: '#64748b', fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(99, 102, 241, 0.08)' }} />
              <Bar dataKey="appointments" name="Appointments" radius={[8, 8, 0, 0]} maxBarSize={44}>
                {statusChart.map(row => <Cell key={row.status} fill={row.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </article>
    </section>

    <section className="mb-5 rounded-2xl border border-indigo-100/80 bg-white/95 p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Branches &amp; doctors</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Teams assigned to each CareFlow location</p>
        </div>
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">{doctors.length} doctors</span>
      </div>
      {branches.length ? <div className="grid gap-3 md:grid-cols-2">{branches.map((branch, idx) => {
        const assigned = doctors.filter(doctor => doctor.branchId === branch.id);
        return <article key={branch.id} className="rounded-xl border border-indigo-100/70 bg-gradient-to-br from-slate-50/90 to-white p-4 transition hover:border-indigo-200 hover:shadow-sm dark:border-slate-800 dark:from-slate-800/60 dark:to-slate-900/80">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: branchColors[idx % branchColors.length] }} />
              <div>
                <h3 className="font-semibold text-slate-800 dark:text-white">{branch.name}</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{branch.address}</p>
              </div>
            </div>
            <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-indigo-200/80 dark:bg-slate-800 dark:text-indigo-300 dark:ring-slate-700">{assigned.length} doctors</span>
          </div>
          {assigned.length ? <ul className="mt-3 max-h-72 divide-y divide-slate-200/70 overflow-y-auto pr-1 dark:divide-slate-700/60">{assigned.map(doctor => <li key={doctor.id} className="flex items-center justify-between gap-3 py-2"><div><p className="text-sm font-medium text-slate-700 dark:text-slate-200">{doctor.user.fullName}</p><p className="text-xs text-indigo-600/90 dark:text-indigo-400">{doctor.specialization}{doctor.roomNumber ? ` · ${doctor.roomNumber}` : ''}{doctor.scheduleStartTime && doctor.scheduleEndTime ? ` · ${doctor.scheduleStartTime} - ${doctor.scheduleEndTime}` : ''}</p></div><span className="shrink-0 text-xs text-slate-400">{doctor.user.email}</span></li>)}</ul> : <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No doctors assigned yet.</p>}
        </article>;
      })}</div> : <p className="rounded-xl bg-slate-50 px-4 py-8 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">No branches found.</p>}
    </section>

    <section className="mb-5 overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/95 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <div className="px-5 py-4">
        <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Appointments across branches</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Patient visits and check-in status</p>
      </div>
      <div className="max-h-96 overflow-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="sticky top-0 z-10 border-y border-indigo-100 bg-indigo-50/95 text-[11px] uppercase tracking-wider text-indigo-900/70 backdrop-blur-xs dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300">
            <tr><th className="px-5 py-3">Patient</th><th className="px-5 py-3">Doctor / branch</th><th className="px-5 py-3">Time</th><th className="px-5 py-3">Queue</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Action</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {appointments.map(appointment => (
              <tr key={appointment.id} className="transition hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30">
                <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">{appointment.patient?.fullName ?? 'Patient'}<span className="block text-xs font-normal text-slate-500 dark:text-slate-400">{appointment.patient?.age != null ? `${appointment.patient.age} years` : 'Age not provided'}</span></td>
                <td className="px-5 py-3 text-slate-700 dark:text-slate-200">{appointment.slot.doctor?.user?.fullName ?? 'Doctor'}<span className="block text-xs text-slate-400">{appointment.slot.branch?.name}</span></td>
                <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{formatDateTime(appointment.slot.startTime)}</td>
                <td className="px-5 py-3 font-semibold text-indigo-700 dark:text-indigo-300">#{appointment.queueNumber}</td>
                <td className="px-5 py-3"><StatusPill status={appointment.status} /></td>
                <td className="px-5 py-3">{appointment.status === 'BOOKED' && <button onClick={() => void checkIn(appointment)} className="rounded-lg bg-gradient-to-r from-indigo-600 to-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98]">Check in</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {appointments.length === 0 && <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">No appointments found.</div>}
    </section>

    <section className="overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/95 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
      <div className="px-5 py-4">
        <h2 className="font-semibold tracking-tight text-slate-900 dark:text-white">Audit logs</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Recent changes across CareFlow</p>
      </div>
      <div className="max-h-96 overflow-auto">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="sticky top-0 z-10 border-y border-indigo-100 bg-indigo-50/95 text-[11px] uppercase tracking-wider text-indigo-900/70 backdrop-blur-xs dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300">
            <tr><th className="px-5 py-3">Actor</th><th className="px-5 py-3">Action</th><th className="px-5 py-3">Entity</th><th className="px-5 py-3">Old status</th><th className="px-5 py-3">New status</th><th className="px-5 py-3">When</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {logs.map(log => (
              <tr key={log.id} className="transition hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30">
                <td className="px-5 py-3 text-slate-800 dark:text-slate-100">{log.actor?.fullName ?? '—'}<span className="block text-xs text-slate-400">{log.actor?.role ?? ''}</span></td>
                <td className="px-5 py-3 font-medium text-indigo-700 dark:text-indigo-300">{log.action}</td>
                <td className="px-5 py-3 text-slate-600 dark:text-slate-300">{log.entityType}</td>
                <td className="px-5 py-3">{log.oldValue?.status ? <StatusPill status={log.oldValue.status} /> : '—'}</td>
                <td className="px-5 py-3">{log.newValue?.status ? <StatusPill status={log.newValue.status} /> : '—'}</td>
                <td className="px-5 py-3 text-slate-500 dark:text-slate-400">{formatDateTime(log.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {logs.length === 0 && <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">No audit records yet.</div>}
    </section>

    {modal && <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-xs" role="dialog" aria-modal="true" aria-labelledby="owner-modal-title">
      <section className="w-full max-w-xl overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-start justify-between bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-4 text-white">
          <div>
            <h2 id="owner-modal-title" className="text-lg font-semibold">{modal === 'branch' ? 'Add a branch' : 'Add a doctor'}</h2>
            <p className="mt-0.5 text-xs text-indigo-100">{modal === 'branch' ? 'Create a new CareFlow location.' : 'Create an approved doctor account with four slots for today.'}</p>
          </div>
          <button onClick={() => setModal(null)} aria-label="Close dialog" className="grid h-8 w-8 place-items-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white"><X size={17} /></button>
        </div>
        <div className="p-5">
          {modal === 'branch' ? (
            <form onSubmit={event => void createBranch(event)} className="space-y-3">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Branch name<input required value={branchForm.name} onChange={e => setBranchForm({ ...branchForm, name: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-200">Address<input required value={branchForm.address} onChange={e => setBranchForm({ ...branchForm, address: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <button disabled={savingDoctor} className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-50">{savingDoctor ? 'Saving…' : 'Create branch'}</button>
            </form>
          ) : (
            <form onSubmit={event => void createDoctor(event)} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Full name<input required value={form.fullName} onChange={e => setForm({ ...form, fullName: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Email<input required type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Temporary password<input required minLength={6} type="password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Specialization<input required value={form.specialization} onChange={e => setForm({ ...form, specialization: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Branch<select required value={form.branchId} onChange={e => setForm({ ...form, branchId: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40"><option value="">Select a branch</option>{branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}</select></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Room number<input required placeholder="e.g. Room 101" value={form.roomNumber} onChange={e => setForm({ ...form, roomNumber: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">Start time<input required type="time" value={form.scheduleStartTime} onChange={e => setForm({ ...form, scheduleStartTime: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <label className="text-sm font-medium text-slate-700 dark:text-slate-200">End time<input required type="time" value={form.scheduleEndTime} onChange={e => setForm({ ...form, scheduleEndTime: e.target.value })} className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40" /></label>
              <button disabled={savingDoctor || branches.length === 0} className="sm:col-span-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98] disabled:opacity-50">{savingDoctor ? 'Adding doctor…' : 'Create doctor'}</button>
            </form>
          )}
          {formError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">{formError}</p>}
        </div>
      </section>
    </div>}
  </PageShell>;
}
