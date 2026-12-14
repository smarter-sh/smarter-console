/** The rows of a page that checks, and then adds, several things at once: the Add New User and Add New Account pages. */
import { useRef, useState, type ClipboardEvent } from "react";

import { accountErrors } from "@/lib/account";

/** A row, with what the api said about it, if it was asked since the row last changed. */
export interface BatchRow<Result> {
  id: string;
  result: Result | null;
}

/**
 * Sends rows, a few at a time.
 *
 * @param rows - The rows.
 * @param chunkSize - The most rows in one request.
 * @param send - Sends some rows, and returns a result for each, in the same order.
 * @param onResults - Called after each request, with the results of its rows, by the rows' ids.
 * @throws ApiError if a request fails: the rows after it weren't sent.
 */
export async function sendInChunks<Row extends { id: string }, Result>(
  rows: Row[],
  chunkSize: number,
  send: (chunk: Row[]) => Promise<Result[]>,
  onResults: (results: Map<string, Result>) => void,
): Promise<void> {
  for (let start = 0; start < rows.length; start += chunkSize) {
    const chunk = rows.slice(start, start + chunkSize);
    const chunkResults = await send(chunk);
    const results = new Map<string, Result>();
    chunk.forEach((row, index) => results.set(row.id, chunkResults[index]));
    onResults(results);
  }
}

/**
 * Handles a paste into any field of a page: a spreadsheet's cells become rows, and one cell, or a word, is pasted into
 * its field as usual.
 */
export function pasteCells(event: ClipboardEvent, busy: boolean, onPasteCells: (text: string) => void) {
  const text = event.clipboardData.getData("text");
  if (!/[\t\n]/.test(text.trim())) return;
  event.preventDefault();
  if (!busy) onPasteCells(text);
}

/**
 * The state of such a page: its rows, of which there is always at least one, whether a request is running, and the
 * error to show.
 *
 * @param makeRow - Makes an empty row.
 */
export function useBatchRows<Result, Row extends BatchRow<Result>>(makeRow: () => Row) {
  const [rows, setRows] = useState<Row[]>(() => [makeRow()]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  return {
    rows,
    setRows,
    busy,
    error,

    /** Shows the results of some rows. */
    setResults(results: Map<string, Result>) {
      setRows((current) => current.map((row) => ({ ...row, result: results.get(row.id) ?? row.result })));
    },

    /** Forgets every result, when they were about something else. */
    clearResults() {
      setRows((current) => current.map((row) => ({ ...row, result: null })));
    },

    /** Changes a row, which must then be checked again. */
    changeRow(id: string, values: Partial<Row>) {
      setRows((current) => current.map((row) => (row.id === id ? { ...row, ...values, result: null } : row)));
    },

    removeRow(id: string) {
      setRows((current) => {
        const others = current.filter((row) => row.id !== id);
        return others.length > 0 ? others : [makeRow()];
      });
    },

    clear() {
      setRows([makeRow()]);
      setError("");
    },

    /**
     * Replaces the rows with those that a function reads from a file or from pasted cells, or shows the message of
     * its error.
     *
     * @param read - The function.
     */
    importRows(read: () => Row[]) {
      setError("");
      try {
        setRows(read());
      } catch (e) {
        setError((e as Error).message);
      }
    },

    /** Runs a request, during which the page is busy, and shows its error if it fails. */
    async run(request: () => Promise<void>) {
      setBusy(true);
      setError("");
      try {
        await request();
      } catch (e) {
        setError(accountErrors(e).detail);
      }
      setBusy(false);
    },
  };
}

/**
 * Shows the results of a check or an addition, which are at the top of the form, above its buttons.
 *
 * @returns The ref of the form's card, and a function that scrolls to the first thing that was refused, or else to the
 * top of the card.
 */
export function useShowResults() {
  const card = useRef<HTMLDivElement>(null);

  function showResults() {
    // after React has shown them.
    window.setTimeout(() => {
      const target = card.current?.querySelector("[data-refused]") ?? card.current;
      target?.scrollIntoView?.({ behavior: "smooth", block: target === card.current ? "start" : "center" });
    });
  }

  return { card, showResults };
}
