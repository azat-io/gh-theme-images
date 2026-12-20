# Contributing to gh-theme-images

## Reporting bugs

Include a minimal README snippet that reproduces the problem. Show the expected
output and the actual output or error message.

## Pull requests

1. Use Node.js 26 and pnpm 12 to match CI. Run `pnpm install`.
2. Mirror the [core](./core) file structure in [test](./test). For example,
   cover `core/convert-readme.js` in `test/convert-readme.test.js`. Run
   `pnpm test:unit` to check your changes.
3. Run `pnpm test` before opening a pull request.

Explain what changed and why. Follow
[Conventional Commits](https://www.conventionalcommits.org/) for commit messages
and pull request titles, e.g. `fix: preserve image alt text`.
