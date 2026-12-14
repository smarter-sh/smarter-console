/**
 * The panel of a diagram that explains what settings result in: a title, a line that says how to read it, and the
 * diagram itself, in the colors of the diagrams in Smarter's documentation, which are the same in the light and the
 * dark theme.
 *
 * DiagramBanner is what the diagram comes down to, in a sentence, and DiagramData shows a diagram's data, or that it
 * is loading, or why it can't be shown.
 *
 * Usage:
 * <Diagram title={gettext("What happens to a prompt")} intro={gettext("...")}>
 *   <DiagramData data={data} error={error}>{(path) => <Path path={path} />}</DiagramData>
 * </Diagram>
 */
import { useId, type ReactNode } from "react";

import { gettext } from "../../lib/i18n";
import "./styles.css";

/** What a color says: it goes on, it stops, look at this, it is off or unknown, or a model. */
export type DiagramTone = "good" | "bad" | "warn" | "off" | "model";

export interface DiagramProps {
  title: string;
  /** How to read the diagram. */
  intro: string;
  /** Words beside the title, e.g. that the diagram is a preview. */
  badge?: string | null;
  className?: string;
  children: ReactNode;
}

export function Diagram({ title, intro, badge, className = "", children }: DiagramProps) {
  const titleId = useId();
  return (
    <div className={`smarter-diagram ${className}`} role="group" aria-labelledby={titleId}>
      <div className="d-flex flex-wrap align-items-center gap-3 mb-1">
        <div id={titleId} className="fs-4 fw-bold">
          {title}
        </div>
        {badge && <span className="smarter-diagram-badge fs-8 fw-bold">{badge}</span>}
      </div>
      <p className="smarter-diagram-muted fs-7 mb-5">{intro}</p>
      {children}
    </div>
  );
}

const BANNER_ICONS: Record<DiagramTone, string> = {
  good: "check-circle",
  bad: "cross-circle",
  warn: "information-5",
  off: "information-5",
  model: "information-5",
};

export function DiagramBanner({ tone, children }: { tone: DiagramTone; children: ReactNode }) {
  return (
    <div className="smarter-diagram-banner fs-7" data-tone={tone} role="status">
      <i className={`ki-outline ki-${BANNER_ICONS[tone]} fs-2`} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}

export interface DiagramDataProps<TData> {
  data: TData | undefined;
  error: Error | null;
  children: (data: TData) => ReactNode;
}

export function DiagramData<TData>({ data, error, children }: DiagramDataProps<TData>) {
  if (data !== undefined) return <>{children(data)}</>;
  if (error) {
    return (
      <p className="smarter-diagram-muted mb-0" role="alert">
        {error.message}
      </p>
    );
  }
  return <p className="smarter-diagram-muted mb-0">{gettext("Loading...")}</p>;
}
