# tools

Command-line helpers that run with Node, outside the app.

## Contents:
- [./make-submission.mjs](./make-submission.mjs): `yarn submission`. Packages the project as `submission.zip` in the project folder: the files (without `node_modules/`, build output or `.git/`) plus `history.bundle`, a copy of the full git history that `git clone history.bundle` restores. It stops if there are uncommitted changes; `yarn submission --force` packages the files anyway.
