/** The files of an app's repository as a tree of folders, as an editor shows them. */
import type { AppFileItem } from "../contract.gen";

export interface FileNode {
  /** The file's or the folder's own name, e.g. Design.md. */
  name: string;
  /** Its path from the repository's root, e.g. docs/Design.md. */
  path: string;
  /** The file, or null for a folder. */
  file: AppFileItem | null;
  /** What a folder holds: its folders, then its files, by name. */
  children: FileNode[];
}

/** Whether a file, or any file of a folder, is one of these. */
export function holdsFile(node: FileNode, ids: ReadonlySet<number>): boolean {
  if (node.file) return ids.has(node.file.id);
  return ids.size > 0 && node.children.some((child) => holdsFile(child, ids));
}

/** Folders before files, and then by name, whatever its case. */
function compareNodes(a: FileNode, b: FileNode): number {
  if (!a.file !== !b.file) return a.file ? 1 : -1;
  return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
}

/** The tree of a list of files, by their paths. */
export function fileTree(files: AppFileItem[]): FileNode[] {
  const root: FileNode = { name: "", path: "", file: null, children: [] };
  for (const file of files) {
    const names = file.path.split("/");
    let folder = root;
    names.forEach((name, index) => {
      const isFile = index === names.length - 1;
      const path = names.slice(0, index + 1).join("/");
      let node = folder.children.find((child) => child.path === path);
      if (!node) {
        node = { name, path, file: isFile ? file : null, children: [] };
        folder.children.push(node);
      }
      folder = node;
    });
  }
  const sort = (nodes: FileNode[]) => {
    nodes.sort(compareNodes);
    nodes.forEach((node) => sort(node.children));
  };
  sort(root.children);
  return root.children;
}

/** What a name's color says in the tree: a file that is new, changed or deleted, or nothing to say. */
export type Change = "new" | "modified" | "deleted" | "";

/** A file's change, or a folder's: that of what it holds, and modified if that differs. */
export function changeOf({ file, children }: FileNode): Change {
  if (file) return file.state && file.state !== "applied" ? file.state : "";
  const changes = new Set(children.map(changeOf).filter(Boolean));
  if (changes.size === 0) return "";
  return changes.size === 1 ? [...changes][0] : "modified";
}

/** The icon of a file, by its extension: a class of Bootstrap's icons. */
export function fileIcon(name: string): string {
  if (name.endsWith(".md")) return "bi-markdown-fill";
  if (/\.ya?ml$/.test(name)) return "bi-filetype-yml";
  if (name.endsWith(".json")) return "bi-filetype-json";
  if (name.endsWith(".svg")) return "bi-diagram-3-fill";
  if (name.endsWith(".py")) return "bi-filetype-py";
  if (name.startsWith(".")) return "bi-gear-fill";
  return "bi-file-text";
}

/** A file's name, without its folders, as an editor's tab shows it. */
export function fileName(path: string): string {
  return path.split("/").at(-1) ?? path;
}
