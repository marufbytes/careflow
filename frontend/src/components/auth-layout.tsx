import type { ReactNode } from 'react';
import { Activity, CalendarDays, ShieldCheck, Stethoscope } from 'lucide-react';

const features = [
  { icon: CalendarDays, title: 'Multi-branch booking', text: 'Find the right specialist and time across Dhaka.' },
  { icon: Activity, title: 'Live queue', text: 'Track real-time queue updates as consultations move.' },
  { icon: ShieldCheck, title: 'Clear audit trail', text: 'Every care action stays transparent and accountable.' },
];

export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-100 via-indigo-50/60 to-teal-50/70 dark:from-slate-950 dark:via-indigo-950/60 dark:to-slate-900 lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-blue-700 to-teal-600 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
        <div className="pointer-events-none absolute -right-24 top-20 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-24 bottom-16 h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="relative">
          <a href="/" className="inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-white">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur-md">
              <Stethoscope size={20} />
            </span>
            CareFlow<span className="text-teal-200">.</span>
          </a>
          <div className="mt-16 max-w-lg">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white backdrop-blur-md">
              <Stethoscope size={14} /> Care, connected
            </span>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight text-white xl:text-5xl">
              A smoother way to manage every visit.
            </h1>
            <p className="mt-4 max-w-md text-base leading-7 text-blue-100/90">
              Book with confidence and keep each care journey moving smoothly across all branches.
            </p>
          </div>
        </div>
        <div className="relative grid gap-3">
          {features.map(({ icon: Icon, title, text }) => (
            <div
              key={title}
              className="flex items-center gap-4 rounded-2xl border border-white/20 bg-white/10 p-4 shadow-lg shadow-indigo-950/15 backdrop-blur-md transition duration-200 hover:bg-white/15"
            >
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/20 text-white ring-1 ring-white/25">
                <Icon size={19} />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">{title}</p>
                <p className="mt-0.5 text-sm text-blue-100/85">{text}</p>
              </div>
            </div>
          ))}
        </div>
        <p className="relative text-xs text-blue-100/75">CareFlow · Multi-Branch Healthcare &amp; Live Queue</p>
      </aside>
      <section className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
        {children}
      </section>
    </main>
  );
}
