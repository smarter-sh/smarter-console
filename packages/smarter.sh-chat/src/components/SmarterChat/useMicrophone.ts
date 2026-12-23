/**
 * The microphone's work: recording what the person says, and turning it into text with the LLMClient's transcription
 * api, which the chat puts in the message box for the person to read, change and send.
 *
 * The LLMClient's manifest turns the microphone on, with spec.config.media.transcription, which the configuration
 * reports as llmclient.app_microphone. The browser asks the person for the microphone the first time.
 */
import { useEffect, useRef, useState } from "react";

import { loggerPrefix } from "@/const";
import { sendRecording } from "@/lib/api";
import type { Configuration } from "@/components/SmarterChat/useConfiguration";
import type { Contract } from "@/types";

/** The longest recording, in seconds. A recording stops by itself then. */
export const MAX_RECORDING_SECONDS = 120;

/** The recording's bit rate: speech needs little, and it keeps two minutes well under the api's limit. */
export const RECORDING_BITS_PER_SECOND = 32000;

/** A recording's format, e.g. webm. */
type RecordingFormat = Contract.PromptChatApiRecording["format"];

/** The formats that the transcription api reads, by the MIME type that a browser records in, in order of preference. */
const RECORDING_FORMATS: [string, RecordingFormat][] = [
  ["audio/webm", "webm"],
  ["audio/ogg", "ogg"],
  ["audio/mp4", "mp4"],
];

/** Whether the microphone is off, recording, or waiting for the text. */
export type MicrophoneState = "idle" | "recording" | "transcribing";

/** The browser's first format that the api reads, or null if it records in none of them. */
export function recordingFormat(): { mimeType: string; format: RecordingFormat } | null {
  if (typeof MediaRecorder === "undefined") return null;
  for (const [mimeType, format] of RECORDING_FORMATS) {
    if (MediaRecorder.isTypeSupported(mimeType)) return { mimeType, format };
  }
  return null;
}

/** A recording's bytes, base64-encoded, as the api takes them. */
export async function base64Of(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  // btoa() takes a string of one character per byte. It is built in pieces, because a spread of a large array
  // overflows the call stack.
  let binary = "";
  const pieceSize = 0x8000;
  for (let start = 0; start < bytes.length; start += pieceSize) {
    binary += String.fromCharCode(...bytes.subarray(start, start + pieceSize));
  }
  return btoa(binary);
}

export function useMicrophone(
  { apiUrl, config, cookies, context, sessionUser }: Configuration,
  onTranscript: (text: string) => void,
  addError: (error: unknown) => void,
) {
  const [state, setState] = useState<MicrophoneState>("idle");
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<number | null>(null);

  const available =
    !!config?.llmclient?.app_microphone && !!navigator.mediaDevices?.getUserMedia && recordingFormat() !== null;

  // a recording that is still going when the chat goes away stops, and lets go of the microphone.
  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
    };
  }, []);

  /** Sends the recording, and gives its text to onTranscript. A failure is added to the thread. */
  async function transcribe(blob: Blob, format: RecordingFormat) {
    if (!config) return;
    setState("transcribing");
    try {
      const data = await base64Of(blob);
      const text = await sendRecording(apiUrl, cookies, context, config, { format, data }, sessionUser());
      if (text) onTranscript(text);
    } catch (error) {
      console.error(`${loggerPrefix} Transcribing the recording failed:`, error);
      addError(error);
    } finally {
      setState("idle");
    }
  }

  /** Starts recording, once the person lets the browser use the microphone. */
  async function start() {
    const recording = recordingFormat();
    if (!available || !recording || state !== "idle") return;
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      console.error(`${loggerPrefix} The microphone is not available:`, error);
      addError(error);
      return;
    }
    const recorder = new MediaRecorder(stream, {
      mimeType: recording.mimeType,
      audioBitsPerSecond: RECORDING_BITS_PER_SECOND,
    });
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = null;
      recorderRef.current = null;
      // the browser's microphone indicator goes off.
      for (const track of stream.getTracks()) track.stop();
      const blob = new Blob(chunks, { type: recording.mimeType });
      if (blob.size === 0) {
        setState("idle");
        return;
      }
      void transcribe(blob, recording.format);
    };
    recorderRef.current = recorder;
    recorder.start();
    setState("recording");
    timerRef.current = window.setTimeout(stop, MAX_RECORDING_SECONDS * 1000);
  }

  /** Stops recording, which sends the recording. */
  function stop() {
    const recorder = recorderRef.current;
    if (recorder && recorder.state !== "inactive") recorder.stop();
  }

  /** The button's action: starts a recording, or stops the one that is going. */
  function toggle() {
    if (state === "recording") {
      stop();
    } else {
      void start();
    }
  }

  return { available, state, toggle };
}

export type Microphone = ReturnType<typeof useMicrophone>;
