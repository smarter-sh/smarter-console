/**
 * App Builder's introduction: a large dialog of a few pages, which explains what App Builder is for and how it works.
 *
 * Next and Back, the dots, and the left and right arrow keys move between its pages. Escape, the close button, Skip and a
 * click outside it close it, as its last page's buttons do.
 *
 * Props:
 * - onClose (function): The person closed it. Its argument is whether they saw the last page.
 * - onShowWindows (function): The person asked on the last page to be shown around the app's page. Without it, the button
 *   is left out, e.g. where there is no app.
 */
import { gettext, interpolate, keepFocusInside } from "@smarter/common";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";

import { Hero } from "./Hero";
import { tourPages } from "./pages";
import "./tour.css";

export interface TourDialogProps {
  onClose: (completed: boolean) => void;
  onShowWindows?: () => void;
}

export function TourDialog({ onClose, onShowWindows }: TourDialogProps) {
  const pages = tourPages();
  const last = pages.length - 1;
  const [index, setIndex] = useState(0);
  const { title, lead, layout, points } = pages[index];
  const titleId = useId();
  const leadId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);

  // the focus is on each page's main button, so that Enter goes on.
  useEffect(() => primaryRef.current?.focus(), [index]);

  const goTo = (next: number) => setIndex(Math.max(0, Math.min(last, next)));
  const close = () => onClose(index === last);

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      close();
    } else if (event.key === "ArrowRight") {
      goTo(index + 1);
    } else if (event.key === "ArrowLeft") {
      goTo(index - 1);
    } else {
      keepFocusInside(event, dialogRef.current);
    }
  };

  return createPortal(
    // a click outside the dialog closes it: a mouse convenience, whose keyboard equivalent is Escape.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="smarter-app-builder-tour"
      data-bs-theme="dark"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the dialog handles its own keys. */}
      <div
        ref={dialogRef}
        className="smarter-app-builder-tour-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={leadId}
        onKeyDown={handleKeyDown}
      >
        <button type="button" className="smarter-app-builder-tour-close" aria-label={gettext("Close")} onClick={close}>
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
        <div key={index} className="smarter-app-builder-tour-page">
          {index === 0 && <Hero />}
          <p className="smarter-app-builder-tour-eyebrow">
            {index === 0
              ? gettext("Welcome to App Builder")
              : interpolate(gettext("Step %(step)s of %(steps)s"), { step: index + 1, steps: pages.length })}
          </p>
          <h2 id={titleId}>{title}</h2>
          <p id={leadId} className="smarter-app-builder-tour-lead">
            {lead}
          </p>
          {points.length > 0 && (
            <ul className={`smarter-app-builder-tour-${layout}`}>
              {points.map((point) => (
                <li key={point.icon}>
                  <i className={`bi ${point.icon}`} aria-hidden="true" />
                  <div>
                    <h3>{point.title}</h3>
                    <p>{point.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
        <footer>
          <div className="smarter-app-builder-tour-dots">
            {pages.map((page, each) => (
              <button
                key={page.title}
                type="button"
                aria-label={interpolate(gettext("Go to step %(step)s"), { step: each + 1 })}
                aria-current={each === index ? "step" : undefined}
                onClick={() => goTo(each)}
              />
            ))}
          </div>
          {index === 0 ? (
            <button type="button" onClick={close}>
              {gettext("Skip")}
            </button>
          ) : (
            <button type="button" onClick={() => goTo(index - 1)}>
              {gettext("Back")}
            </button>
          )}
          {index === last && onShowWindows && (
            <button type="button" onClick={() => onClose(true)}>
              {gettext("Start designing")}
            </button>
          )}
          <button
            ref={primaryRef}
            type="button"
            className="smarter-app-builder-tour-primary"
            onClick={() => {
              if (index < last) goTo(index + 1);
              else if (onShowWindows) onShowWindows();
              else onClose(true);
            }}
          >
            {index < last ? gettext("Next") : onShowWindows ? gettext("Show me around") : gettext("Start designing")}
          </button>
        </footer>
      </div>
    </div>,
    document.body,
  );
}
