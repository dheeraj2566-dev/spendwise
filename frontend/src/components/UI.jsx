import { LoaderCircle, Search } from "lucide-react";

export function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[.15em] text-leaf">{eyebrow}</p>}
        <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-[27px]">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function LoadingState({ label = "Loading your data..." }) {
  return <div className="flex min-h-[220px] items-center justify-center gap-2 text-sm text-muted"><LoaderCircle className="animate-spin text-leaf" size={19} />{label}</div>;
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="card flex min-h-[220px] flex-col items-center justify-center p-8 text-center">
      <p className="font-semibold text-ink">We couldn’t load this data</p>
      <p className="mt-1 max-w-md text-sm text-muted">{message}</p>
      {onRetry && <button className="mt-4 rounded-lg bg-forest px-4 py-2 text-sm font-semibold text-white hover:bg-[#205b47]" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, description, action }) {
  return <div className="flex flex-col items-center justify-center px-6 py-14 text-center"><div className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-mint text-leaf"><Search size={20} /></div><p className="font-semibold text-ink">{title}</p><p className="mt-1 max-w-sm text-sm text-muted">{description}</p>{action && <div className="mt-4">{action}</div>}</div>;
}

export function PrimaryButton({ children, className = "", ...props }) {
  return <button className={`inline-flex items-center justify-center gap-2 rounded-xl bg-forest px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#205b47] disabled:cursor-not-allowed disabled:opacity-60 ${className}`} {...props}>{children}</button>;
}

export function SecondaryButton({ children, className = "", ...props }) {
  return <button className={`inline-flex items-center justify-center gap-2 rounded-xl border border-[#dfe7e1] bg-white px-4 py-2.5 text-sm font-semibold text-[#405148] transition hover:bg-[#f7faf7] disabled:opacity-60 ${className}`} {...props}>{children}</button>;
}
