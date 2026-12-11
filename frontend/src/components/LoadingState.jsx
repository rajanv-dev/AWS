export default function LoadingState({ rows = 4 }) {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4 animate-pulse">
          <div className="h-4 w-1/4 rounded bg-slate-200" />
          <div className="h-4 w-1/3 rounded bg-slate-100" />
          <div className="h-4 w-1/5 rounded bg-slate-200" />
          <div className="ml-auto h-4 w-16 rounded bg-slate-100" />
        </div>
      ))}
    </div>
  );
}
