# GH Theme Images

[![Version](https://img.shields.io/npm/v/gh-theme-images.svg?color=fff&labelColor=000)](https://npmjs.com/package/gh-theme-images)
[![Code Coverage](https://img.shields.io/codecov/c/github/azat-io/gh-theme-images.svg?color=fff&labelColor=000)](https://codecov.io/gh/azat-io/gh-theme-images)
[![GitHub License](https://img.shields.io/badge/license-MIT-232428.svg?color=fff&labelColor=000)](https://github.com/azat-io/gh-theme-images/blob/main/license.md)

Keep one README with light and dark images for GitHub, npm, and
[npmx.dev](https://npmx.dev).

## Why

GitHub
[introduced theme-specific image URLs](https://github.blog/changelog/2021-11-24-specify-theme-context-for-images-in-markdown/)
in November 2021 and
[made `<picture>` support generally available](https://github.blog/changelog/2022-08-15-specify-theme-context-for-images-in-markdown-ga/)
in August 2022. Its
[documentation](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/quickstart-for-writing-on-github#adding-an-image-to-suit-your-visitors)
shows how to use `prefers-color-scheme` to switch images.

On October 16, 2026, I
[reported a regression in GitHub's new repository view](https://github.com/orgs/community/discussions/210469).
The page didn't load GitHub's `<themed-picture>` component, so the browser
picked the image based on the system theme. With a dark desktop and a light
GitHub theme, you could end up with a white logo on a white page.

The original `#gh-light-mode-only` and `#gh-dark-mode-only` suffixes still
follow the reader's GitHub theme. npm and npmx.dev ignore them and show both
images. GH Theme Images converts each pair into a standard `<picture>` before
you publish to npm.

## Example

In your README, put the two links next to each other, light first. Add the theme
suffixes to `href` only.

```html
<a href="https://example.com/logo-light.svg#gh-light-mode-only">
  <img
    src="https://example.com/logo-light.svg"
    alt="Acme"
  />
</a>
<a href="https://example.com/logo-dark.svg#gh-dark-mode-only">
  <img
    src="https://example.com/logo-dark.svg"
    alt="Acme"
  />
</a>
```

The CLI writes the `<picture>` on one line to preserve Markdown formatting.
Here's the same markup expanded for readability, with the original light image
as the fallback.

```html
<picture>
  <source
    srcset="https://example.com/logo-light.svg"
    media="(prefers-color-scheme: light)"
  />
  <source
    srcset="https://example.com/logo-dark.svg"
    media="(prefers-color-scheme: dark)"
  />
  <img
    src="https://example.com/logo-light.svg"
    alt="Acme"
  />
</picture>
```

To link the logo to a page, use that page's URL in both `href` attributes and
keep the theme suffixes. The CLI wraps the `<picture>` in a single link to that
page.

## Publishing

The CLI requires Node.js 22.12 or later and has no runtime dependencies. Install
it as a dev dependency.

```sh
pnpm add -D gh-theme-images
```

Add a script to `package.json` or replace your existing `ci:readme` command.

```json
{
  "scripts": {
    "ci:readme": "gh-theme-images"
  }
}
```

The CLI rewrites `README.md` **in place**, regardless of filename case. Run it
in the package directory just before `npm publish` in CI. Leave the generated
change uncommitted so GitHub keeps the original markup.

```yaml
- name: Prepare README for npm
  run: pnpm run ci:readme

- name: Publish to npm
  run: npm publish
```

Run `gh-theme-images --help` or `gh-theme-images --version` without changing any
files. The CLI rejects file paths and other arguments.

The release workflows for
[Mootant](https://github.com/mootantjs/mootant/blob/main/.github/workflows/release.yml)
and
[Todoctor](https://github.com/azat-io/todoctor/blob/main/.github/workflows/release.yml)
show where to run `ci:readme`.

## Contributing

See
[Contributing Guide](https://github.com/azat-io/gh-theme-images/blob/main/contributing.md).

## License

MIT &copy; [Azat S.](https://azat.io)
