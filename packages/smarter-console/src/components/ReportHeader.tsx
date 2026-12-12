/**
 * The header of a chosen report: the way back to every report, its name and the question that it answers, and the
 * other reports of its section, so that a user goes from one to the next without returning to the gallery.
 *
 * Props:
 * - subject (Subject): The chosen report.
 * - offered (Subject[]): Every report that the user may see, of which its section's are shown.
 *
 * Usage:
 * <ReportHeader subject={subject} offered={visibleSubjects(session)} />
 */
import { gettext, interpolate } from "@smarter/common";
import { Link } from "react-router";

import { REPORTS_PATH } from "@/lib/const";
import { subjectGroups, subjectUrl, type Subject } from "@/lib/reports";

import { ReportIcon } from "./ReportIcon";
import "./ReportGallery.css";

export function ReportHeader({ subject, offered }: { subject: Subject; offered: Subject[] }) {
  const group = subjectGroups().find((candidate) => candidate.key === subject.group)!;
  const siblings = offered.filter((candidate) => candidate.group === subject.group);
  return (
    <header className="mb-6">
      <Link to={REPORTS_PATH} className="d-inline-block fs-7 fw-semibold mb-4">
        <i className="ki-outline ki-arrow-left fs-6 text-primary me-1" aria-hidden="true" />
        {gettext("Every report")}
      </Link>
      <div className="d-flex align-items-center gap-4 mb-4">
        <ReportIcon icon={subject.icon} color={group.color} />
        <div>
          <h2 className="fs-2 fw-bold text-gray-900 mb-0">{subject.label}</h2>
          <p className="fs-6 text-gray-700 mb-0">{subject.question}</p>
        </div>
      </div>
      <nav aria-label={interpolate(gettext("Reports: %(section)s"), { section: group.label })}>
        <ul className="nav nav-tabs nav-line-tabs fs-6 fw-semibold">
          {siblings.map((sibling) => {
            const isCurrent = sibling.kind === subject.kind;
            return (
              <li key={sibling.kind} className="nav-item">
                <Link
                  to={subjectUrl(sibling.kind)}
                  className={`nav-link ${isCurrent ? "active text-primary" : "text-gray-700"}`}
                  aria-current={isCurrent ? "page" : undefined}
                >
                  {sibling.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
