/** Reading the rows of a CSV file, or of cells copied from a spreadsheet, for the pages that add several things at once. */

/** What separates a text's cells, going by its first line. */
function findSeparator(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0];
  return ["\t", ";"].find((candidate) => firstLine.includes(candidate)) ?? ",";
}

/**
 * The cells of a CSV file, or of cells copied from a spreadsheet, which are separated by tabs. A European
 * spreadsheet's CSV file is separated by semicolons. A cell may be quoted, and then have separators, line breaks and
 * doubled quotes.
 *
 * @param text - The text.
 * @param separator - What separates the cells, or undefined to tell it from the first line.
 * @returns The rows that have any text, each one's cells without the spaces around them.
 */
export function parseCells(text: string, separator: string = findSeparator(text)): string[][] {
  const rows: string[][] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;

  function endCell() {
    cells.push(cell.trim());
    cell = "";
  }
  function endRow() {
    endCell();
    if (cells.some(Boolean)) rows.push(cells);
    cells = [];
  }

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (character !== '"') {
        cell += character;
      } else if (text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = false;
      }
    } else if (character === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (character === separator) {
      endCell();
    } else if (character === "\n") {
      endRow();
    } else {
      cell += character;
    }
  }
  endRow();
  return rows;
}

/**
 * The field that a header's cell names, or null for a column that the page doesn't use.
 *
 * @param header - The cell.
 * @param columnNames - The names that a header may give each field, in lower case, without spaces and punctuation.
 */
export function columnField<Field extends string>(
  header: string,
  columnNames: Record<Field, readonly string[]>,
): Field | null {
  const name = header.toLowerCase().replace(/[^a-z0-9]/g, "");
  for (const [field, names] of Object.entries(columnNames) as [Field, readonly string[]][]) {
    if (names.includes(name)) return field;
  }
  return null;
}

/** Whether a cell says yes. */
export function isYes(value: string): boolean {
  return ["yes", "y", "true", "t", "1", "x"].includes(value.toLowerCase());
}

/** Whether a cell says no. One that is neither yes nor no leaves a field's default. */
export function isNo(value: string): boolean {
  return ["no", "n", "false", "f", "0"].includes(value.toLowerCase());
}

/**
 * The text of a CSV file, without a byte order mark. Excel saves one as UTF-8 or, by default on some systems, as
 * Windows-1252, whose accented letters aren't valid UTF-8.
 */
export async function readCsvFile(file: File): Promise<string> {
  const bytes = await file.arrayBuffer();
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}
