import assert from "node:assert/strict";
import { mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  drainInbox,
  formatMessages,
  MESSAGE_HEADER,
  pendingMessageNames,
  resolveInboxDir,
} from "../src/core.ts";

test("uses PI_STEER_INBOX_DIR, resolving relative paths against cwd", () => {
  assert.equal(resolveInboxDir({ PI_STEER_INBOX_DIR: "/abs/inbox" }, "/work"), "/abs/inbox");
  assert.equal(resolveInboxDir({ PI_STEER_INBOX_DIR: "rel/inbox" }, "/work"), "/work/rel/inbox");
});

test("falls back to .pi/steer-inbox under cwd", () => {
  assert.equal(resolveInboxDir({}, "/work"), "/work/.pi/steer-inbox");
  assert.equal(resolveInboxDir({ PI_STEER_INBOX_DIR: "  " }, "/work"), "/work/.pi/steer-inbox");
});

test("only finished .md and .txt files are pending, in name order", () => {
  assert.deepEqual(
    pendingMessageNames([
      "0002-b.txt",
      "0001-a.md",
      "0003-c.md.tmp",
      "0000-old.md.done",
      ".hidden.md",
      "notes.json",
    ]),
    ["0001-a.md", "0002-b.txt"],
  );
});

test("formats every file as a section after the header", () => {
  assert.equal(
    formatMessages([
      { name: "0001-a.md", text: "first\n" },
      { name: "0002-b.md", text: "  second  " },
    ]),
    `${MESSAGE_HEADER}\n\n## 0001-a.md\n\nfirst\n\n## 0002-b.md\n\nsecond`,
  );
});

test("drains pending files and marks them delivered", async () => {
  const dir = await mkdtemp(join(tmpdir(), "steer-inbox-"));
  await writeFile(join(dir, "0002-b.md"), "two");
  await writeFile(join(dir, "0001-a.md"), "one");
  await writeFile(join(dir, "0003-c.md.tmp"), "half written");

  assert.deepEqual(await drainInbox(dir), [
    { name: "0001-a.md", text: "one" },
    { name: "0002-b.md", text: "two" },
  ]);
  assert.deepEqual((await readdir(dir)).sort(), [
    "0001-a.md.done",
    "0002-b.md.done",
    "0003-c.md.tmp",
  ]);
  assert.deepEqual(await drainInbox(dir), []);
});

test("a missing inbox delivers nothing", async () => {
  assert.deepEqual(await drainInbox(join(tmpdir(), "steer-inbox-does-not-exist")), []);
});
