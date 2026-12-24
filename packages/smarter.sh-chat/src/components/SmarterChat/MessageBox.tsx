/**
 * The message box, with the files that the person attached above it, and the microphone beside it when the LLMClient has one.
 *
 * The chat UI kit's MessageInput sends nothing without text, so a message of files alone is sent from here: onSendFiles
 * takes the Enter key and the send button while the text is empty.
 *
 * The chat UI kit's ChatContainer recognizes its parts by their component, so this one is rendered with
 * as={MessageInput}, which says which part it is, as ChatHeader is with as={ConversationHeader}.
 */
import { Button, MessageInput } from "@chatscope/chat-ui-kit-react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { gettext } from "@/lib/i18n";
import { MicrophoneIcon, StopRecordingIcon } from "@/components/SmarterChat/icons";
import { DraftAttachments } from "@/components/SmarterChat/AttachmentChips";
import type { Attachments } from "@/components/SmarterChat/useAttachments";
import type { Microphone } from "@/components/SmarterChat/useMicrophone";

interface MessageBoxProps {
  /** Which part of the ChatContainer this is. See above. */
  as: typeof MessageInput;
  microphone: Microphone;
  attachments: Attachments;
  /** Sends the files without a text, or null when there is a text, or there are no files to send. */
  onSendFiles: (() => void) | null;
  /** What the page says above the message box, e.g. a hint. */
  notice?: ReactNode;
  /** Whether the chat takes no message now, e.g. before its configuration arrives. */
  disabled: boolean;
  /** The MessageInput. */
  children: ReactNode;
}

function MessageBox({ microphone, attachments, onSendFiles, notice, disabled, children }: MessageBoxProps) {
  const onKeyDown = (event: KeyboardEvent) => {
    if (!onSendFiles || event.key !== "Enter" || event.shiftKey) return;
    // Enter on a file's remove button is that button's.
    if (!(event.target instanceof Element) || !event.target.closest("[contenteditable]")) return;
    event.preventDefault();
    event.stopPropagation();
    onSendFiles();
  };
  const onClick = (event: MouseEvent) => {
    if (!onSendFiles || !(event.target instanceof Element) || !event.target.closest(".cs-button--send")) return;
    event.stopPropagation();
    onSendFiles();
  };
  const recording = microphone.state === "recording";
  const transcribing = microphone.state === "transcribing";
  let label = gettext("Say your message");
  if (recording) {
    label = gettext("Stop recording");
  } else if (transcribing) {
    label = gettext("Writing down what you said");
  }
  return (
    <div className="smarter-chat-message-area">
      {notice}
      {/* the input and the button inside are what the person uses. */}
      {}
      <div className="smarter-chat-message-box" onKeyDownCapture={onKeyDown} onClickCapture={onClick}>
        <DraftAttachments items={attachments.items} onRemove={attachments.remove} />
        {children}
        {microphone.available && (
          <Button
            className="smarter-chat-microphone"
            icon={recording ? <StopRecordingIcon /> : <MicrophoneIcon />}
            aria-label={label}
            aria-pressed={recording}
            title={label}
            disabled={disabled || transcribing}
            onClick={microphone.toggle}
          />
        )}
      </div>
    </div>
  );
}

export default MessageBox;
