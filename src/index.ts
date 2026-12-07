import { readdir } from "node:fs/promises";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";
import { drainInbox, formatMessages, pendingMessageNames, resolveInboxDir } from "./core.js";

const CUSTOM_TYPE = "steer-inbox";

export default function steerInbox(pi: ExtensionAPI) {
  const dir = resolveInboxDir(process.env, process.cwd());
  let draining = false;

  // Collects pending files into one steer message. Steer messages are delivered
  // after the current turn's tool calls and before the next model request.
  async function deliver(triggerTurn: boolean): Promise<void> {
    if (draining) return;
    draining = true;
    try {
      const messages = await drainInbox(dir);
      if (messages.length === 0) return;
      pi.sendMessage(
        { customType: CUSTOM_TYPE, content: formatMessages(messages), display: true },
        { deliverAs: "steer", triggerTurn },
      );
    } finally {
      draining = false;
    }
  }

  // Files already waiting when a run starts join that run.
  pi.on("before_agent_start", async () => {
    await deliver(false);
  });

  // Files dropped while the agent works arrive at the next turn boundary.
  pi.on("turn_end", async () => {
    await deliver(true);
  });

  pi.registerCommand("steer-inbox", {
    description: "Show the steer inbox directory and how many messages are waiting",
    handler: async (_args, ctx) => {
      let pending = 0;
      try {
        pending = pendingMessageNames(await readdir(dir)).length;
      } catch {
        // A missing directory simply has nothing waiting.
      }
      ctx.ui.notify(`steer inbox: ${dir} (${pending} waiting)`, "info");
    },
  });
}
