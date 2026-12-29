import type { LucideIcon } from 'lucide-react';

type StatTone = 'blue' | 'indigo' | 'violet' | 'teal' | 'green' | 'amber' | 'rose';

const toneStyles: Record<StatTone, { card: string; icon: string }> = {
  blue: {
    card: 'border-t-blue-500 bg-gradient-to-br from-blue-50/90 via-white to-white dark:border-t-blue-400 dark:from-blue-950/40 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-blue-600 text-white shadow-md shadow-blue-500/25',
  },
  indigo: {
    card: 'border-t-indigo-500 bg-gradient-to-br from-indigo-50/90 via-white to-white dark:border-t-indigo-400 dark:from-indigo-950/45 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-indigo-600 text-white shadow-md shadow-indigo-500/25',
  },
  violet: {
    card: 'border-t-violet-500 bg-gradient-to-br from-violet-50/90 via-white to-white dark:border-t-violet-400 dark:from-violet-950/45 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-violet-600 text-white shadow-md shadow-violet-500/25',
  },
  teal: {
    card: 'border-t-teal-500 bg-gradient-to-br from-teal-50/90 via-white to-white dark:border-t-teal-400 dark:from-teal-950/45 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-teal-600 text-white shadow-md shadow-teal-500/25',
  },
  green: {
    card: 'border-t-emerald-500 bg-gradient-to-br from-emerald-50/90 via-white to-white dark:border-t-emerald-400 dark:from-emerald-950/40 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-emerald-600 text-white shadow-md shadow-emerald-500/25',
  },
  amber: {
    card: 'border-t-amber-500 bg-gradient-to-br from-amber-50/90 via-white to-white dark:border-t-amber-400 dark:from-amber-950/35 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-amber-500 text-white shadow-md shadow-amber-500/25',
  },
  rose: {
    card: 'border-t-rose-500 bg-gradient-to-br from-rose-50/90 via-white to-white dark:border-t-rose-400 dark:from-rose-950/40 dark:via-slate-900/80 dark:to-slate-900/80',
    icon: 'bg-rose-500 text-white shadow-md shadow-rose-500/25',
  },
};

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'indigo',
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  tone?: StatTone;
}) {
  const style = toneStyles[tone];
  return (
    <article
      className={`rounded-2xl border border-slate-200/80 border-t-4 p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-800 sm:p-5 ${style.card}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">{value}</p>
        </div>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${style.icon}`}>
          <Icon size={19} />
        </span>
      </div>
      <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">{hint}</p>
    </article>
  );
}

export function StatusPill({ status }: { status: string }) {
  const colors: Record<string, string> = {
    BOOKED: 'bg-blue-100 text-blue-800 ring-blue-300/70 dark:bg-blue-500/20 dark:text-blue-300 dark:ring-blue-400/30',
    CHECKED_IN: 'bg-amber-100 text-amber-800 ring-amber-300/70 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/30',
    IN_PROGRESS: 'bg-violet-100 text-violet-800 ring-violet-300/70 dark:bg-violet-500/20 dark:text-violet-300 dark:ring-violet-400/30',
    COMPLETED: 'bg-emerald-100 text-emerald-800 ring-emerald-300/70 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/30',
    APPROVED: 'bg-emerald-100 text-emerald-800 ring-emerald-300/70 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/30',
    PENDING: 'bg-amber-100 text-amber-800 ring-amber-300/70 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/30',
    CHANGES_REQUESTED: 'bg-amber-100 text-amber-800 ring-amber-300/70 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/30',
    REJECTED: 'bg-rose-100 text-rose-800 ring-rose-300/70 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-400/30',
    RESCHEDULE_REQUIRED: 'bg-rose-100 text-rose-800 ring-rose-300/70 dark:bg-rose-500/20 dark:text-rose-300 dark:ring-rose-400/30',
    CANCELLED: 'bg-slate-200/80 text-slate-700 ring-slate-300/70 dark:bg-slate-700/60 dark:text-slate-300 dark:ring-slate-600/50',
  };
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
        colors[status] ?? 'bg-slate-100 text-slate-700 ring-slate-300/70 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-700'
      }`}
    >
      {status.replaceAll('_', ' ')}
    </span>
  );
}
