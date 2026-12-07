# Contributing

`pi-steer-inbox` delivers files from an inbox directory to a running Pi or Oh My Pi session as steer messages.

## Development

```sh
pnpm install
pnpm run check
PI_STEER_INBOX_DIR=/tmp/steer-inbox pi -e ./src/index.ts
```

Before opening a pull request:

1. Keep the delivery contract explicit: which files are read, their order, and how delivered files are marked.
2. Add a behavior test for every changed rule in `src/core.ts`.
3. Update the README when the directory resolution, file rules, or message format changes.
4. Run `pnpm pack --dry-run` and inspect the published file list.
5. Confirm tracked files contain no credentials, personal data, or machine-specific paths.
