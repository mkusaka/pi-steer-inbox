# Security policy

## Trust model

`pi-steer-inbox` runs with the local user's permissions. Install only packages and versions you trust.

The extension reads `.md` and `.txt` files from one inbox directory and passes their contents to the model as instructions. Anyone who can write to that directory can therefore direct the agent, including its tool calls, with the authority of the user who started it. Keep the directory owned by and writable only for that user, and do not point `PI_STEER_INBOX_DIR` at a shared or world-writable location.

The extension sends nothing over the network. It renames delivered files to `<name>.done` and never deletes files.

## Supported versions

Security fixes target the latest published package version.

## Report a vulnerability

Use GitHub private vulnerability reporting for this repository. Do not open a public issue for an undisclosed vulnerability.
