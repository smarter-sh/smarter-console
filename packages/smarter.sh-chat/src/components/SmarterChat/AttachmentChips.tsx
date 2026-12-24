/**
 * Attached files: a thumbnail, or a sheet of paper, with each file's name and size. In the message box, a file can be
 * removed, and says whether it is ready. In the conversation, it opens.
 */
import { gettext, interpolate } from "@/lib/i18n";
import { isPending, type DraftAttachment } from "@/components/SmarterChat/useAttachments";
import { NewChatIcon as DocumentIcon } from "@/components/SmarterChat/icons";
import { sizeText } from "@/lib/messages";
import type { Attachment } from "@/types";

/** A file's picture: the image itself, or an icon. */
function Thumbnail({ url }: { url: string | null }) {
  if (url) return <img className="smarter-chat-chip-image" src={url} alt="" />;
  return (
    <span className="smarter-chat-chip-icon">
      <DocumentIcon />
    </span>
  );
}

/** A file of a message in the conversation. */
function SentChip({ file }: { file: Attachment }) {
  const content = (
    <>
      <Thumbnail url={file.kind === "image" && file.url ? file.url : null} />
      <strong className="smarter-chat-chip-name">{file.name}</strong>
      <span className="smarter-chat-chip-detail">{sizeText(file)}</span>
    </>
  );
  if (!file.url) return <span className="smarter-chat-chip">{content}</span>;
  return (
    <a className="smarter-chat-chip" href={file.url} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  );
}

/** The files of a message in the conversation. */
export function SentAttachments({ files }: { files: Attachment[] }) {
  if (files.length === 0) return null;
  return (
    <div className="smarter-chat-chips">
      {files.map((file) => (
        <SentChip key={file.token} file={file} />
      ))}
    </div>
  );
}

/** What a file in the message box says beside its name. */
function draftDetail(item: DraftAttachment): string {
  if (item.error) return item.error;
  if (!item.attachment) return gettext("Uploading…");
  if (isPending(item)) return gettext("Reading…");
  return sizeText(item.attachment);
}

/** The files in the message box. */
export function DraftAttachments({ items, onRemove }: { items: DraftAttachment[]; onRemove: (key: number) => void }) {
  if (items.length === 0) return null;
  return (
    <ul className="smarter-chat-chips smarter-chat-chips-draft" aria-label={gettext("Attached files")}>
      {items.map((item) => (
        <li
          key={item.key}
          className={`smarter-chat-chip ${isPending(item) ? "smarter-chat-chip-pending" : ""} ${item.error ? "smarter-chat-chip-failed" : ""}`}
        >
          <Thumbnail url={item.preview} />
          <strong className="smarter-chat-chip-name">{item.name}</strong>
          <span className="smarter-chat-chip-detail" role={item.error ? "alert" : "status"}>
            {draftDetail(item)}
          </span>
          <button
            type="button"
            aria-label={interpolate(gettext("Remove %(name)s"), { name: item.name })}
            onClick={() => onRemove(item.key)}
          >
            ×
          </button>
        </li>
      ))}
    </ul>
  );
}
