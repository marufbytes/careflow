'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CalendarClock, LogOut, Moon, Pencil, Stethoscope, Sun, Trash2, User as UserIcon, X } from 'lucide-react';
import { StatusPill } from '@/components/dashboard-ui';
import { api, formatDate, formatDateTime, type Role, type User } from '@/lib/api';

type Notification = {
  id: string;
  message: string;
  createdAt: string;
  isRead: boolean;
};

type BannerTheme = 'owner' | 'doctor' | 'patient' | 'default';

const roleBadgeStyle: Record<Role, string> = {
  OWNER: 'bg-indigo-100 text-indigo-800 ring-indigo-300/70 dark:bg-indigo-500/20 dark:text-indigo-300 dark:ring-indigo-400/30',
  DOCTOR: 'bg-teal-100 text-teal-800 ring-teal-300/70 dark:bg-teal-500/20 dark:text-teal-300 dark:ring-teal-400/30',
  PATIENT: 'bg-blue-100 text-blue-800 ring-blue-300/70 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/30',
};

const bannerGradient: Record<BannerTheme, string> = {
  owner: 'from-indigo-600 via-indigo-600 to-violet-600 shadow-indigo-500/20',
  doctor: 'from-teal-600 via-teal-600 to-cyan-600 shadow-teal-500/20',
  patient: 'from-blue-600 via-sky-600 to-teal-500 shadow-blue-500/20',
  default: 'from-indigo-600 via-blue-600 to-teal-500 shadow-indigo-500/20',
};

export function Navbar() {
  const router = useRouter();
  const [role, setRole] = useState<Role | null>(null);
  const [dark, setDark] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState<User | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const loadNotifications = useCallback(async () => {
    if (!localStorage.getItem('careflow_token')) return;
    try {
      const items = await api<Notification[]>('/notifications');
      setNotifications(items);
    } catch {
      // Ignore background notification errors in navbar.
    }
  }, []);

  const loadProfile = useCallback(async () => {
    if (!localStorage.getItem('careflow_token')) return;
    setProfileLoading(true);
    setProfileError('');
    try {
      const me = await api<User>('/auth/me');
      setProfile(me);
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : 'Could not load profile');
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const savedRole = localStorage.getItem('careflow_role') as Role | null;
    setRole(savedRole);
    const isDark = localStorage.getItem('careflow_theme') === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    setDark(isDark);
    if (localStorage.getItem('careflow_token')) {
      void loadNotifications();
      const handleRefresh = () => void loadNotifications();
      window.addEventListener('careflow:notifications-updated', handleRefresh);
      const timer = window.setInterval(handleRefresh, 30000);
      return () => {
        window.removeEventListener('careflow:notifications-updated', handleRefresh);
        window.clearInterval(timer);
      };
    }
  }, [loadNotifications]);

  useEffect(() => {
    if (!notifOpen) return;
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setNotifOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setNotifOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [notifOpen]);

  useEffect(() => {
    if (!profileOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setProfileOpen(false);
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [profileOpen]);

  function toggleTheme() {
    const next = !dark;
    setDark(next);
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('careflow_theme', next ? 'dark' : 'light');
  }

  function toggleNotifications() {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      setProfileOpen(false);
      const hadUnread = notifications.some((n) => !n.isRead);
      if (hadUnread) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      }
      void (async () => {
        try {
          const items = await api<Notification[]>('/notifications');
          const hasUnread = hadUnread || items.some((n) => !n.isRead);
          if (hasUnread) {
            await api('/notifications/read', { method: 'PATCH' });
            setNotifications(items.map((n) => ({ ...n, isRead: true })));
          } else {
            setNotifications(items);
          }
        } catch {
          // Ignore background notification errors in navbar.
        }
      })();
    }
  }

  function openProfileModal() {
    setNotifOpen(false);
    setProfileOpen(true);
    void loadProfile();
  }

  async function handleDeleteAccount() {
    if (!profile || profile.role === 'OWNER') return;
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your CareFlow account? This action cannot be undone.',
    );
    if (!confirmed) return;

    setDeleting(true);
    setProfileError('');
    try {
      await api('/auth/profile', { method: 'DELETE' });
      localStorage.removeItem('careflow_token');
      localStorage.removeItem('careflow_role');
      setProfileOpen(false);
      router.push('/login');
    } catch (e) {
      setProfileError(e instanceof Error ? e.message : 'Could not delete account');
    } finally {
      setDeleting(false);
    }
  }

  function logout() {
    localStorage.removeItem('careflow_token');
    localStorage.removeItem('careflow_role');
    router.push('/login');
  }

  const doctorInfo = profile?.doctor ?? profile?.doctorProfile ?? null;
  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return <>
    <header className="sticky top-0 z-40 border-b border-indigo-100/80 bg-white/80 backdrop-blur-md transition-colors dark:border-slate-800 dark:bg-slate-900/80">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <Link href="/" className="group flex items-center gap-2.5 text-xl font-bold tracking-tight">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-white shadow-md shadow-indigo-500/25 transition-transform duration-200 group-hover:scale-105">
            <Stethoscope size={18} />
          </span>
          <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-500 bg-clip-text text-transparent">
            CareFlow
          </span>
          <span className="-ml-2 text-teal-500">.</span>
        </Link>
        <div className="flex items-center gap-2.5">
          {role && (
            <span className={`hidden rounded-full px-3 py-1.5 text-[11px] font-bold tracking-wide ring-1 ring-inset sm:inline-block ${roleBadgeStyle[role]}`}>
              {role}
            </span>
          )}
          {role && (
            <Link
              href="/schedules"
              title="Doctor Schedules"
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-indigo-100 bg-white/90 px-2.5 text-sm font-medium text-slate-600 shadow-xs transition hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-teal-500/50 dark:hover:bg-teal-950/50 dark:hover:text-teal-300"
            >
              <CalendarClock size={16} />
              <span className="hidden md:inline">Doctor Schedules</span>
            </Link>
          )}
          {role && (
            <button
              type="button"
              onClick={openProfileModal}
              aria-label="Open profile"
              title="Profile"
              className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-100 bg-white/90 text-slate-600 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
            >
              <UserIcon size={16} />
            </button>
          )}
          {role && (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={toggleNotifications}
                aria-label="Notifications"
                aria-expanded={notifOpen}
                title="Notifications"
                className="relative grid h-9 w-9 place-items-center rounded-xl border border-indigo-100 bg-white/90 text-slate-600 shadow-xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-indigo-500/50 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
              >
                <Bell size={16} />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 px-1 text-[10px] font-bold text-white shadow-sm">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-indigo-100 bg-white/95 shadow-xl shadow-indigo-950/10 backdrop-blur-md sm:w-96 dark:border-slate-700 dark:bg-slate-900/95">
                  <div className="flex items-center justify-between border-b border-indigo-100/80 bg-gradient-to-r from-indigo-50/80 to-teal-50/60 px-4 py-3 dark:border-slate-800 dark:from-indigo-950/60 dark:to-slate-900">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-white">Notifications</h2>
                    {unreadCount > 0 && (
                      <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-xs font-semibold text-white">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  {notifications.length > 0 ? (
                    <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
                      {notifications.map((note) => (
                        <li key={note.id} className="flex gap-3 px-4 py-3 transition hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30">
                          <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${note.isRead ? 'bg-slate-300 dark:bg-slate-600' : 'bg-indigo-600 dark:bg-indigo-400'}`} />
                          <div className="min-w-0">
                            <p className="text-sm leading-5 text-slate-700 dark:text-slate-200">{note.message}</p>
                            <p className="mt-1 text-xs text-slate-400">{formatDateTime(note.createdAt)}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <div className="px-4 py-8 text-center">
                      <Bell size={20} className="mx-auto text-indigo-300 dark:text-indigo-500/60" />
                      <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-200">No notifications yet</p>
                      <p className="mt-0.5 text-xs text-slate-400">You’re all caught up.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
          <button
            onClick={toggleTheme}
            aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
            title={dark ? 'Light mode' : 'Dark mode'}
            className="grid h-9 w-9 place-items-center rounded-xl border border-indigo-100 bg-white/90 text-slate-600 shadow-xs transition hover:border-amber-300 hover:bg-amber-50 hover:text-amber-600 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800/80 dark:text-amber-300 dark:hover:border-amber-500/50 dark:hover:bg-amber-950/40"
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <button
            onClick={logout}
            className="inline-flex items-center gap-2 rounded-xl border border-indigo-100 bg-white/90 px-3 py-2 text-sm font-medium text-slate-600 shadow-xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 active:scale-[0.97] dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
          >
            <LogOut size={15} /> <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </nav>
    </header>

    {profileOpen && (
      <div
        className="fixed inset-0 z-50 grid place-items-center bg-slate-950/60 p-4 backdrop-blur-xs"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        onClick={(e) => { if (e.target === e.currentTarget) setProfileOpen(false); }}
      >
        <section className="w-full max-w-md overflow-hidden rounded-2xl border border-indigo-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900">
          <div className="flex items-center justify-between bg-gradient-to-r from-indigo-600 via-blue-600 to-teal-500 px-5 py-4 text-white">
            <h2 id="profile-modal-title" className="text-base font-semibold">My Profile</h2>
            <button
              type="button"
              onClick={() => setProfileOpen(false)}
              aria-label="Close profile dialog"
              className="grid h-8 w-8 place-items-center rounded-lg text-white/80 transition hover:bg-white/15 hover:text-white"
            >
              <X size={17} />
            </button>
          </div>

          <div className="p-5">
            {profileLoading && !profile ? (
              <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Loading profile…</p>
            ) : profile ? (
              <>
                <div className="flex flex-col items-center text-center">
                  <div className="grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-indigo-600 via-blue-600 to-teal-500 text-white shadow-lg shadow-indigo-500/25 ring-4 ring-indigo-100 dark:ring-indigo-900/50">
                    <UserIcon size={28} />
                  </div>
                  <h3 className="mt-3 text-lg font-bold tracking-tight text-slate-900 dark:text-white">{profile.fullName}</h3>
                  <span className={`mt-1.5 rounded-full px-3 py-1 text-[11px] font-bold tracking-wide ring-1 ring-inset ${roleBadgeStyle[profile.role]}`}>
                    {profile.role}
                  </span>
                </div>

                <dl className="mt-5 divide-y divide-indigo-100/70 rounded-xl border border-indigo-100/80 bg-indigo-50/40 px-4 text-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-800/60">
                  <ProfileRow label="Email" value={profile.email} />
                  <ProfileRow label="Member Since" value={profile.createdAt ? formatDate(profile.createdAt) : '—'} />

                  {profile.role === 'PATIENT' && (
                    <ProfileRow label="Age" value={profile.age != null ? `${profile.age} years` : 'Not provided'} />
                  )}

                  {profile.role === 'DOCTOR' && (
                    <>
                      <ProfileRow label="Specialization" value={doctorInfo?.specialization ?? '—'} />
                      <ProfileRow label="Assigned Branch" value={doctorInfo?.branch?.name ?? 'Unassigned'} />
                      <ProfileRow label="Room Number" value={doctorInfo?.roomNumber ?? 'Not assigned'} />
                      <ProfileRow
                        label="Working Hours"
                        value={
                          doctorInfo?.scheduleStartTime && doctorInfo?.scheduleEndTime
                            ? `${doctorInfo.scheduleStartTime} - ${doctorInfo.scheduleEndTime}`
                            : 'Not set'
                        }
                      />
                      <div className="flex items-center justify-between gap-4 py-3">
                        <dt className="text-slate-500 dark:text-slate-400">Approval Status</dt>
                        <dd>{doctorInfo?.approvalStatus ? <StatusPill status={doctorInfo.approvalStatus} /> : '—'}</dd>
                      </div>
                      <ProfileRow
                        label="Slot Duration"
                        value={doctorInfo?.slotDurationMinutes ? `${doctorInfo.slotDurationMinutes} minutes` : '—'}
                      />
                    </>
                  )}

                  {profile.role === 'OWNER' && (
                    <ProfileRow label="Workspace Role" value="System Owner / Multi-Branch Administrator" />
                  )}
                </dl>

                {profileError && (
                  <p role="alert" className="mt-3 rounded-xl bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                    {profileError}
                  </p>
                )}

                <div className="mt-5 flex flex-col gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      router.push('/profile/edit');
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-blue-700 active:scale-[0.98]"
                  >
                    <Pencil size={15} />
                    Edit Profile
                  </button>
                  <button
                    type="button"
                    disabled={profile.role === 'OWNER' || deleting}
                    onClick={() => void handleDeleteAccount()}
                    className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                  >
                    <Trash2 size={15} />
                    {deleting ? 'Deleting…' : 'Delete Account'}
                  </button>
                </div>

                {profile.role === 'OWNER' && (
                  <p className="mt-2.5 text-center text-xs text-slate-400 dark:text-slate-500">
                    The primary Owner account cannot be deleted.
                  </p>
                )}
              </>
            ) : (
              <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {profileError || 'Could not load profile details.'}
              </p>
            )}
          </div>
        </section>
      </div>
    )}
  </>;
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <dt className="shrink-0 text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className="text-right font-medium text-slate-800 dark:text-slate-100">{value}</dd>
    </div>
  );
}

export function PageShell({
  title,
  subtitle,
  theme = 'default',
  children,
  action,
}: {
  title: string;
  subtitle?: string;
  theme?: BannerTheme;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/60 to-teal-50/70 dark:from-slate-950 dark:via-indigo-950/60 dark:to-slate-900">
      <Navbar />
      <main className="mx-auto max-w-6xl px-5 py-7 text-slate-800 dark:text-slate-100">
        <div
          className={`relative mb-6 overflow-hidden rounded-2xl bg-gradient-to-r p-6 text-white shadow-lg ${bannerGradient[theme]}`}
        >
          <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 left-1/3 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="relative flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[.16em] text-white/80">
                CareFlow workspace
              </p>
              <h1 className="mt-1 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-1 text-sm text-white/85">{subtitle}</p>
              )}
            </div>
            {action && <div className="relative z-10">{action}</div>}
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
