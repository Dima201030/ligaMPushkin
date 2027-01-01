import { cn } from "@/lib/utils";

function splitTitle(title: string) {
  const parts = title.trim().split(/\s+/);
  if (parts.length < 2) return { lead: title, accent: "" };
  return { lead: parts.slice(0, -1).join(" "), accent: parts[parts.length - 1] };
}

export function OrganizerHeader({
  eyebrow,
  title,
  description,
  actions,
  meta,
}: {
  eyebrow?: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}) {
  const { lead, accent } = splitTitle(title);
  return (
    <header className="ahead print:hidden">
      <div className="ahead-main">
        {eyebrow ? <div className="ahead-eyebrow">{eyebrow}</div> : null}
        <h1 className="ahead-title">
          {lead}
          {accent ? (
            <>
              {" "}
              <em>{accent}</em>
            </>
          ) : null}
        </h1>
        {description ? <p className="ahead-desc">{description}</p> : null}
        {meta ? <div className="ahead-tags">{meta}</div> : null}
      </div>
      {actions ? <div className="ahead-actions">{actions}</div> : null}
    </header>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  bodyClassName,
  flush = false,
  eyebrow,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  flush?: boolean;
  eyebrow?: string;
}) {
  return (
    <section className={cn("pnl", className)}>
      {(title || action) && (
        <div className="pnl-head">
          <div>
            {eyebrow ? <div className="pnl-eyebrow">{eyebrow}</div> : null}
            {title ? <h2 className="pnl-title">{title}</h2> : null}
            {description ? <p className="pnl-sub">{description}</p> : null}
          </div>
          {action}
        </div>
      )}
      <div className={cn("pnl-body", flush && "pnl-body--flush", bodyClassName)}>{children}</div>
    </section>
  );
}

export function OrgStat({
  label,
  value,
  hint,
  hintTone = "muted",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  hintTone?: "muted" | "positive" | "warning" | "negative";
  icon?: React.ReactNode;
  tone?: "accent" | "positive" | "warning" | "negative" | "neutral";
  trend?: { value: string; positive?: boolean };
}) {
  return (
    <div className="stat">
      <span className="stat-k">{label}</span>
      <span className="stat-v">{value}</span>
      {hint ? (
        <span className="stat-h">
          {hintTone === "positive" ? <em className="up">{hint}</em> : hint}
        </span>
      ) : null}
    </div>
  );
}

export function DemoNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p role="status" className={cn("arow-note", className)}>
      {children}
    </p>
  );
}

export function Toolbar({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("ahead-actions", className)}>{children}</div>;
}

export function MiniLabel({ children }: { children: React.ReactNode }) {
  return <p className="pnl-eyebrow">{children}</p>;
}

export function StatLine({ children }: { children: React.ReactNode }) {
  return <div className="statline">{children}</div>;
}
