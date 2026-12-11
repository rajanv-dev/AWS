const VARIANT_MAP = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  SUSPENDED: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  SUPER_ADMIN: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  ORG_ADMIN: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  EMPLOYEE: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  INFO: 'bg-slate-100 text-slate-700 ring-slate-500/20',
  WARNING: 'bg-amber-50 text-amber-700 ring-amber-600/20',
  ERROR: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  Enterprise: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  Growth: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  Starter: 'bg-slate-100 text-slate-700 ring-slate-500/20'
};

export default function Badge({ value, label }) {
  const style = VARIANT_MAP[value] || 'bg-slate-100 text-slate-700 ring-slate-500/20';
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style}`}>
      {label || value}
    </span>
  );
}
