# Lake: large objects

## What

`references/lake.md` covers objects of up to 5 GiB (video, audio,
archives):

- `alva lake objects put --file <local>` sends a file over 48 MiB straight to
  object storage in resumable chunks (toolkit #272, gateway #1689, alfs
  #437). It gets no automatic text, so pass `--text-file`; an upsert
  re-upload of the same content is `SKIPPED` before any byte is sent.
  `--path` objects stay at most 64 MiB.
- `alva lake objects get --output <file>` downloads an object of any size;
  without it a read returns at most 32 MiB.
- `@alva/lake` `putObject` sends files over 48 MiB the same way (8 MiB chunks)
  from 1.2.0 (sdk-monorepo #805).
- An unfinished upload holds its size against the 2 GiB quota until it
  completes or expires.

Needs the toolkit release with direct upload (CLI 1.7.0) in the sandbox.
