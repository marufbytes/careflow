'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Building2, CalendarClock, Clock, DoorOpen, Search, Stethoscope } from 'lucide-react';
import { PageShell } from '@/components/navbar';
import { StatCard } from '@/components/dashboard-ui';
import { api, type Role } from '@/lib/api';

type Branch = { id: string; name: string; address: string };
type ScheduleDoctor = {
  id: string;
  branchId: string | null;
  specialization: string;
  roomNumber: string | null;
  scheduleStartTime: string | null;
  scheduleEndTime: string | null;
  user: { fullName: string; email: string };
  branch: Branch | null;
};

export default function SchedulesPage() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [doctors, setDoctors] = useState<ScheduleDoctor[]>([]);
  const [branchFilter, setBranchFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!localStorage.getItem('careflow_token')) {
      router.replace('/login');
      return;
    }
    setRole(localStorage.getItem('careflow_role') as Role | null);
    void Promise.all([api<Branch[]>('/branches'), api<ScheduleDoctor[]>('/doctors')])
      .then(([branchRows, doctorRows]) => {
        setBranches(branchRows);
        setDoctors(doctorRows);
      })
      .catch(e => setError(e instanceof Error ? e.message : 'Could not load schedules'))
      .finally(() => setLoading(false));
  }, [router]);

  // Filter by branch + search text, then sort by branch, room, and start time
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return doctors
      .filter(d => !branchFilter || d.branchId === branchFilter)
      .filter(d => !term || [d.user.fullName, d.specialization, d.roomNumber ?? '', d.branch?.name ?? '']
        .some(value => value.toLowerCase().includes(term)))
      .sort((a, b) =>
        (a.branch?.name ?? '').localeCompare(b.branch?.name ?? '')
        || (a.roomNumber ?? '').localeCompare(b.roomNumber ?? '', undefined, { numeric: true })
        || (a.scheduleStartTime ?? '').localeCompare(b.scheduleStartTime ?? ''));
  }, [doctors, branchFilter, search]);

  const roomsInUse = new Set(rows.filter(d => d.roomNumber).map(d => `${d.branchId}|${d.roomNumber}`)).size;
  const theme = role === 'OWNER' ? 'owner' : role === 'DOCTOR' ? 'doctor' : role === 'PATIENT' ? 'patient' : 'default';

  return (
    <PageShell
      title="Doctor schedules"
      subtitle="See which doctor sits where and when across every CareFlow branch."
      theme={theme}
    >
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <StatCard label="Doctors listed" value={rows.length} hint="Approved doctors in view" icon={Stethoscope} tone="indigo" />
        <StatCard label="Branches" value={branchFilter ? 1 : branches.length} hint={branchFilter ? 'Filtered branch' : 'All CareFlow locations'} icon={Building2} tone="teal" />
        <StatCard label="Rooms in use" value={roomsInUse} hint="Unique branch rooms" icon={DoorOpen} tone="amber" />
      </div>

      <section className="overflow-hidden rounded-2xl border border-indigo-100/80 bg-white/95 shadow-sm dark:border-slate-800 dark:bg-slate-900/80">
        <div className="flex flex-wrap items-end justify-between gap-3 px-5 py-4">
          <div>
            <h2 className="flex items-center gap-2 font-semibold tracking-tight text-slate-900 dark:text-white">
              <CalendarClock size={18} className="text-indigo-600 dark:text-indigo-400" />
              Schedule directory
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Doctor, specialization, branch, room, and working hours</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <select
              value={branchFilter}
              onChange={e => setBranchFilter(e.target.value)}
              aria-label="Filter by branch"
              className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40"
            >
              <option value="">All Branches</option>
              {branches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}
            </select>
            <label className="relative">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search doctor, specialty, room…"
                aria-label="Search schedules"
                className="w-64 rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 dark:border-slate-700 dark:focus:ring-indigo-900/40"
              />
            </label>
          </div>
        </div>

        {error && <p role="alert" className="mx-5 mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300">{error}</p>}

        <div className="max-h-[32rem] overflow-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="sticky top-0 z-10 border-y border-indigo-100 bg-indigo-50/95 text-[11px] uppercase tracking-wider text-indigo-900/70 backdrop-blur-xs dark:border-slate-700 dark:bg-slate-800/95 dark:text-slate-300">
              <tr>
                <th className="px-5 py-3">Doctor</th>
                <th className="px-5 py-3">Specialization</th>
                <th className="px-5 py-3">Branch</th>
                <th className="px-5 py-3">Room</th>
                <th className="px-5 py-3">Time slot</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {rows.map(d => (
                <tr key={d.id} className="transition hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30">
                  <td className="px-5 py-3 font-medium text-slate-800 dark:text-slate-100">
                    {d.user.fullName}
                    <span className="block text-xs font-normal text-slate-400">{d.user.email}</span>
                  </td>
                  <td className="px-5 py-3">
                    <span className="rounded-full bg-teal-100/80 px-2.5 py-1 text-xs font-semibold text-teal-800 dark:bg-teal-500/20 dark:text-teal-300">{d.specialization || '—'}</span>
                  </td>
                  <td className="px-5 py-3 text-slate-700 dark:text-slate-200">{d.branch?.name ?? '—'}</td>
                  <td className="px-5 py-3">
                    {d.roomNumber
                      ? <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100/80 px-2.5 py-1 text-xs font-semibold text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300"><DoorOpen size={12} />{d.roomNumber}</span>
                      : <span className="text-xs text-slate-400">Not assigned</span>}
                  </td>
                  <td className="px-5 py-3">
                    {d.scheduleStartTime && d.scheduleEndTime
                      ? <span className="inline-flex items-center gap-1 rounded-full bg-amber-100/80 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-500/20 dark:text-amber-300"><Clock size={12} />{d.scheduleStartTime} - {d.scheduleEndTime}</span>
                      : <span className="text-xs text-slate-400">Not set</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading schedules…</p>}
          {!loading && rows.length === 0 && <p className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">No doctors match your filters.</p>}
        </div>
      </section>
    </PageShell>
  );
}
