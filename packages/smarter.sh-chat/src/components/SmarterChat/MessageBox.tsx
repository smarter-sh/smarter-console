/**
 * The message box, with the microphone beside it when the LLMClient has one.
 *
 * The chat UI kit's ChatContainer recognizes its parts by their component, so this one is rendered with
 * as={MessageInput}, which says which part it is, as ChatHeader is with as={ConversationHeader}.
 */
import { Button, MessageInput } from "@chatscope/chat-ui-kit-react";
import type { ReactNode } from "react";

import { gettext } from "@/lib/i18n";
import { MicrophoneIcon, StopRecordingIcon } from "@/components/SmarterChat/icons";
import type { Microphone } from "@/components/SmarterChat/useMicrophone";

interface MessageBoxProps {
  /** Which part of the ChatContainer this is. See above. */
  as: typeof MessageInput;
  microphone: Microphone;
  /** Whether the chat takes no message now, e.g. before its configuration arrives. */
  disabled: boolean;
  /** The MessageInput. */
  children: ReactNode;
}

function MessageBox({ microphone, disabled, children }: MessageBoxProps) {
  const recording = microphone.state === "recording";
  const transcribing = microphone.state === "transcribing";
  let label = gettext("Say your message");
  if (recording) {
    label = gettext("Stop recording");
  } else if (transcribing) {
    label = gettext("Writing down what you said");
  }
  return (
    <div className="smarter-chat-message-box">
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
  );
}

export default MessageBox;
