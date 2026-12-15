/**
 * CommunityCard: the card of the dashboard's news of The Smarter Project.
 *
 * Latest Blog Posts, Latest Releases and Latest Runtime Activity share it, so that the three look
 * like one set: a column of CommunityNews's row, whose card has a colored accent along its top,
 * an icon in a tile of the same color beside its title and subtitle, a list of items, and a
 * button in its footer. Each item is a link with a date tile on its left, which highlights when
 * the pointer is over it.
 *
 * :param id: The card's id, e.g. latest-blog-posts.
 * :param title: The card's title, which also names its region.
 * :param subtitle: The line below the title.
 * :param icon: The theme's outline icon, e.g. book-open, for ki-outline ki-book-open.
 * :param color: The theme's color of the accent, the icon and the dates, e.g. primary.
 * :param footer: The footer button's text and url, or null for no footer.
 * :param children: The card's body: a CommunityList, or an error.
 *
 * :example:
 *
 *     <CommunityCard id="latest-blog-posts" title="Latest Blog Posts" subtitle="..." icon="book-open" color="primary"
 *       footer={{ label: "Read the blog", url: "https://blog.smarter.sh", icon: "arrow-right" }}>
 *       <CommunityList>...</CommunityList>
 *     </CommunityCard>
 */
import type { ReactNode } from "react";

import "./styles.css";

/** The theme's colors that a community card may use. */
export type CommunityColor = "primary" | "success" | "info";

export interface CommunityFooter {
  /** The button's text. */
  label: string;
  /** Where it links to, in a new tab. */
  url: string;
  /** The theme's outline icon after the text, e.g. arrow-right. */
  icon: string;
}

interface CommunityCardProps {
  id: string;
  title: string;
  subtitle: string;
  icon: string;
  color: CommunityColor;
  footer: CommunityFooter | null;
  children: ReactNode;
}

interface CommunityItemProps {
  /** The item's link, which opens in a new tab. */
  url: string;
  /** When it happened, in ISO 8601, which the tile shows. */
  dateTime: string;
  /** The color of its date tile. */
  color: CommunityColor;
  /** What the date tile shows above the day, e.g. Dec. */
  month: string;
  /** What the date tile shows big, e.g. 15. */
  day: string;
  /** The item's title or text, and what follows it. */
  children: ReactNode;
}

export function CommunityList({ children }: { children: ReactNode }) {
  return <ul className="community-list list-unstyled mb-0">{children}</ul>;
}

export function CommunityItem({ url, dateTime, color, month, day, children }: CommunityItemProps) {
  return (
    <li>
      <a href={url} target="_blank" rel="noopener noreferrer" className="community-item d-flex align-items-start">
        {/* a calendar page, for the eye: the item's meta line has its date as text. */}
        <span className={`community-date bg-light-${color} text-${color}`} aria-hidden="true" data-date={dateTime}>
          <span className="community-date-month">{month}</span>
          <span className="community-date-day">{day}</span>
        </span>
        <span className="community-item-body">{children}</span>
      </a>
    </li>
  );
}

function CommunityCard({ id, title, subtitle, icon, color, footer, children }: CommunityCardProps) {
  return (
    <div className="col-xl-4">
      <section id={id} aria-label={title} className={`card community-card community-card-${color} h-xl-100`}>
        {/* a band of the card's color, so that its title never looks like one of its items. */}
        <div className="card-header community-card-header align-items-center">
          <div className="d-flex align-items-center">
            <div className="symbol symbol-50px me-4">
              <span className={`symbol-label bg-${color} community-card-icon`}>
                <i className={`ki-outline ki-${icon} fs-1 text-white`}></i>
              </span>
            </div>
            <h3 className="card-title align-items-start flex-column m-0">
              <span className="community-card-title">{title}</span>
              <span className="community-card-subtitle">{subtitle}</span>
            </h3>
          </div>
        </div>
        <div className="card-body pt-5 pb-2">{children}</div>
        {footer && (
          <div className="card-footer border-0 pt-2 pb-6">
            <a
              href={footer.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`btn btn-sm btn-light-${color} fw-bold w-100`}
            >
              {footer.label}
              <i className={`ki-outline ki-${footer.icon} fs-5 ms-2`}></i>
            </a>
          </div>
        )}
      </section>
    </div>
  );
}

export default CommunityCard;
