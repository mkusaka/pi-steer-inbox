import { readdir, readFile, rename } from "node:fs/promises";
import { join, resolve } from "node:path";

/** Environment variable that points the extension at an inbox directory. */
export const INBOX_DIR_ENV = "PI_STEER_INBOX_DIR";

/** Suffix appended to a message file once it has been delivered. */
export const DELIVERED_SUFFIX = ".done";

const MESSAGE_EXTENSIONS = [".md", ".txt"];

export const MESSAGE_HEADER =
  "Messages from the steer inbox. They come from the operator of this session; follow them. When two messages conflict, the later one wins.";

/**
 * The inbox directory for this process: `PI_STEER_INBOX_DIR` when set (relative
 * paths resolve against `cwd`), otherwise `<cwd>/.pi/steer-inbox`.
 */
export function resolveInboxDir(env: NodeJS.ProcessEnv, cwd: string): string {
  const configured = env[INBOX_DIR_ENV]?.trim();
  return configured ? resolve(cwd, configured) : join(cwd, ".pi", "steer-inbox");
}

/**
 * File names that are ready to deliver, oldest name first. Only `.md` and `.txt`
 * files count, so a writer can create `name.md.tmp` and rename it into place.
 * Hidden files and already delivered files are skipped.
 */
export function pendingMessageNames(names: readonly string[]): string[] {
  return names
    .filter((name) => !name.startsWith("."))
    .filter((name) => MESSAGE_EXTENSIONS.some((ext) => name.endsWith(ext)))
    .sort();
}

export type InboxMessage = { name: string; text: string };

/** One message for the model; each file becomes a section headed by its name. */
export function formatMessages(messages: readonly InboxMessage[]): string {
  const sections = messages.map(({ name, text }) => `## ${name}\n\n${text.trim()}`);
  return [MESSAGE_HEADER, ...sections].join("\n\n");
}

/**
 * Reads every pending file, marks it delivered by renaming it to
 * `<name>.done`, and returns the delivered messages in order. A missing inbox
 * yields none. A file that cannot be read or renamed is left in place for the
 * next attempt.
 */
export async function drainInbox(dir: string): Promise<InboxMessage[]> {
  let names: string[];
  try {
    names = await readdir(dir);
  } catch {
    return [];
  }
  const delivered: InboxMessage[] = [];
  for (const name of pendingMessageNames(names)) {
    const path = join(dir, name);
    try {
      const text = await readFile(path, "utf8");
      await rename(path, path + DELIVERED_SUFFIX);
      delivered.push({ name, text });
    } catch {
      // Another process took the file, or it vanished; leave it for the next turn.
    }
  }
  return delivered;
}
