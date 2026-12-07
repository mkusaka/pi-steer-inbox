# pi-steer-inbox

Pi extension that lets you steer a running Pi session from the outside. Drop a Markdown or text file into an inbox directory and the model receives it at the next turn boundary, without stopping the run.

It is meant for headless agents (`pi -p`) driven by scripts or an orchestrator: when instructions change, write a file instead of killing and resuming the agent, so long-running tool calls are not interrupted.

## Install

```sh
# Pi
pi install npm:pi-steer-inbox

# Oh My Pi
omp install npm:pi-steer-inbox
```

## Usage

The inbox directory is `PI_STEER_INBOX_DIR` when it is set (a relative path resolves against the working directory), otherwise `.pi/steer-inbox` under the working directory.

```sh
PI_STEER_INBOX_DIR=/tmp/lane-a/inbox pi -p "Fix the failing test and open a pull request."

# Later, from another shell:
printf 'Only fix the test in src/parser.test.ts; leave the CI config alone.\n' > /tmp/lane-a/inbox/0001-scope.md.tmp
mv /tmp/lane-a/inbox/0001-scope.md.tmp /tmp/lane-a/inbox/0001-scope.md
```

Run `/steer-inbox` to see the directory and how many messages are waiting.

## Delivery

- **When:** files already waiting when a run starts join that run. Files written while the agent works are sent with `pi.sendMessage(..., { deliverAs: "steer" })`: after the current turn's tool calls finish and before the next model request.
- **What:** only files ending in `.md` or `.txt` are read. Hidden files are skipped. Write to a temporary name (for example `name.md.tmp`) and rename it into place so a half-written file is never delivered.
- **Order:** every pending file is combined into one message, sorted by file name, each under a `## <file name>` heading. The message opens with a note that later messages win when two conflict. Prefix file names with a timestamp or counter (`0001-…`, `2026-12-08T10-15-…`) to control the order.
- **After delivery:** each file is renamed to `<name>.done`, so you can tell what was delivered and nothing is sent twice. Remove the `.done` files when you no longer need them.
- **Failures:** a file that cannot be read or renamed stays in place and is retried at the next turn boundary. A missing inbox directory is not an error; the extension does nothing until it exists.

A run that has already finished does not see new files until the next run starts in the same session.

## Security

Anyone who can write to the inbox directory can instruct the agent with the same authority as the user who started it. Keep the directory private to the user running the agent. See [SECURITY.md](SECURITY.md).

## Release

Publishing runs from `.github/workflows/publish.yml` with npm trusted publishing (OIDC, no token) and provenance. Bump `version` in `package.json`, commit, and push the matching `v<version>` tag. The workflow checks that the tag matches `package.json`, runs the checks through `prepack`, and skips versions already on npm.

## License

MIT
