/**
 * The Reports page before a report is chosen: every report that the user may see, as a card with the question that it
 * answers, in sections by what a user comes to find out (see lib/reports), and a search that narrows them as the user
 * types. Each card is a link, so that it can be opened in a new tab. Enter in the search opens the first report found.
 *
 * Props:
 * - offered (Subject[]): The reports to show.
 *
 * Usage:
 * <ReportGallery offered={visibleSubjects(session)} />
 */
import { gettext, interpolate } from "@smarter/common";
import { useState } from "react";
import { Link, useNavigate } from "react-router";

import { searchSubjects, subjectGroups, subjectUrl, type Subject, type SubjectGroup } from "@/lib/reports";

import { ReportIcon } from "./ReportIcon";
import "./ReportGallery.css";

/** A report's card: its icon, its name, and the question that it answers. */
function ReportCard({ subject, group }: { subject: Subject; group: SubjectGroup }) {
  const questionId = `report-${subject.kind}-question`;
  return (
    <Link
      to={subjectUrl(subject.kind)}
      className="report-gallery-card"
      aria-label={subject.label}
      aria-describedby={questionId}
    >
      <ReportIcon icon={subject.icon} color={group.color} />
      <span>
        <span className="d-block fs-6 fw-bold text-gray-900">{subject.label}</span>
        <span id={questionId} className="d-block fs-7 text-gray-700">
          {subject.question}
        </span>
      </span>
    </Link>
  );
}

export function ReportGallery({ offered }: { offered: Subject[] }) {
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const found = searchSubjects(offered, search);

  return (
    <>
      <form
        role="search"
        className="position-relative report-gallery-control mb-8"
        onSubmit={(event) => {
          event.preventDefault();
          if (search.trim() && found.length > 0) void navigate(subjectUrl(found[0].kind));
        }}
      >
        <i
          className="ki-outline ki-magnifier fs-3 text-gray-500 position-absolute top-50 translate-middle-y ms-4"
          aria-hidden="true"
        />
        <input
          type="search"
          className="form-control ps-12"
          aria-label={gettext("Find a report")}
          placeholder={gettext("Find a report, e.g. cost, slow or students")}
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </form>
      {subjectGroups().map((group) => {
        const members = found.filter((subject) => subject.group === group.key);
        if (members.length === 0) return null;
        return (
          <section key={group.key} className="mb-8" aria-labelledby={`report-group-${group.key}`}>
            <h3 id={`report-group-${group.key}`} className="fs-5 fw-bold text-gray-800 mb-3">
              {group.label}
            </h3>
            <div className="report-gallery-cards">
              {members.map((subject) => (
                <ReportCard key={subject.kind} subject={subject} group={group} />
              ))}
            </div>
          </section>
        );
      })}
      <div role="status">
        {found.length === 0 && (
          <p className="text-gray-700">
            {interpolate(gettext("No report matches “%(search)s”."), { search: search.trim() })}{" "}
            <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => setSearch("")}>
              {gettext("Show every report")}
            </button>
          </p>
        )}
      </div>
    </>
  );
}
