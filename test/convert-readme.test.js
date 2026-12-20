import { describe, expect, it } from 'vitest'

import { convertReadme } from '../core/convert-readme.js'

let lightLink =
  '<a href="light.svg#gh-light-mode-only"><img src="light.svg"></a>'
let darkLink = '<a href="dark.svg#gh-dark-mode-only"><img src="dark.svg"></a>'
let pair = [lightLink, darkLink].join('\n')
let byteOrderMark = String.fromCodePoint(0xfeff)

let picture = [
  '<picture>',
  '<source srcset="light.svg" media="(prefers-color-scheme: light)" />',
  '<source srcset="dark.svg" media="(prefers-color-scheme: dark)" />',
  '<img src="light.svg">',
  '</picture>',
].join('')

describe('convertReadme', () => {
  it('converts repeated image pairs and preserves Markdown', () => {
    let result = convertReadme(['# Title', pair, 'Text', pair].join('\n'))

    expect(result).toBe(['# Title', picture, 'Text', picture].join('\n'))
  })

  it('preserves the shared link and the light image attributes', () => {
    let result = convertReadme(
      [
        '<a href="/docs#gh-light-mode-only">',
        '  <img alt="Logo" src="assets/sun.png" width="120" />',
        '</a>',
        '',
        '<a href="/docs#gh-dark-mode-only">',
        '  <img src="assets/moon.png" />',
        '</a>',
      ].join('\n'),
    )

    expect(result).toBe(
      [
        '<a href="/docs"><picture>',
        '<source srcset="assets/sun.png" media="(prefers-color-scheme: light)" />',
        '<source srcset="assets/moon.png" media="(prefers-color-scheme: dark)" />',
        '<img alt="Logo" src="assets/sun.png" width="120" />',
        '</picture></a>',
      ].join(''),
    )
  })

  it.each([
    ['# ', ' Title'],
    ['- ', ' Item'],
    ['> ', ' Quote'],
    ['| ', ' |'],
  ])('keeps images inline after "%s"', (prefix, suffix) => {
    expect(convertReadme(prefix + lightLink + darkLink + suffix)).toBe(
      prefix + picture + suffix,
    )
  })

  it('keeps the next heading separate from the picture', () => {
    expect(convertReadme(`${pair}\n# Heading`)).toBe(`${picture}\n# Heading`)
  })

  it('keeps both lines of a quoted pair in one blockquote', () => {
    let readme = `> ${lightLink}\r\n> ${darkLink}\r\n> Text`
    expect(convertReadme(readme)).toBe(`> ${picture}\r\n> Text`)
  })

  it('keeps a multiline link and fallback on one line', () => {
    let result = convertReadme(
      [
        '<a\n  href="/docs#gh-light-mode-only">',
        '  <img\n    src="sun.svg"\n    alt="My  logo"\n  />',
        '</a>',
        '<a href="/docs#gh-dark-mode-only"><img src="moon.svg"></a>',
      ].join('\n'),
    )

    expect(result).not.toContain('\n')
    expect(result).toContain('<img src="sun.svg" alt="My  logo" />')
  })

  it('distinguishes HTML indentation from indented code', () => {
    let images = `    ${lightLink}\n    ${darkLink}`
    let html = `<p align="center">\n${images}\n</p>`

    expect(convertReadme(`${images}\n\n${html}\n\n${images}`)).toBe(
      `${images}\n\n<p align="center">\n    ${picture}\n</p>\n\n${images}`,
    )
  })

  it.each(['~~~', '```'])('skips %s code fences in quotes', fence => {
    let code = [
      `> ${fence}html`,
      `> ${lightLink}${darkLink}`,
      `> ${fence}`,
    ].join('\n')

    expect(convertReadme(`${code}\n\n${pair}`)).toBe(`${code}\n\n${picture}`)
  })

  it('keeps the example inside an unfinished quoted fence', () => {
    let code = `> ~~~html\n> ${lightLink}\n> ${darkLink}`

    expect(convertReadme(`${code}\n\n${pair}`)).toBe(`${code}\n\n${picture}`)
  })

  it('preserves code fences after a byte order mark', () => {
    let example = `${byteOrderMark}~~~html\n${pair}\n~~~`
    expect(convertReadme(example)).toBe(example)
  })

  it('does not extend inline code into a new paragraph', () => {
    let readme = `A stray \`\n\n${pair}\n\n\`example\``
    expect(convertReadme(readme)).toBe(
      `A stray \`\n\n${picture}\n\n\`example\``,
    )
  })

  it('leaves escaped links and indented examples in quotes alone', () => {
    let readme = `\\${lightLink}\\${darkLink}\n\n>     ${lightLink}${darkLink}`
    expect(convertReadme(readme)).toBe(readme)
  })

  it('escapes spaces in source URLs without double encoding', () => {
    let result = convertReadme(
      [
        '<a href="sun logo.svg#gh-light-mode-only"><img src="sun logo.svg"></a>',
        '<a href="dark%20logo.svg#gh-dark-mode-only"><img src="dark logo.svg"></a>',
      ].join('\n'),
    )

    expect(result).toContain('srcset="sun%20logo.svg"')
    expect(result).toContain('srcset="dark%20logo.svg"')
    expect(result).toContain('<img src="sun logo.svg">')
  })

  it('recognizes equivalent ampersands in image URLs', () => {
    let result = convertReadme(
      [
        '<a href="sun?a=1&amp;b=2#gh-light-mode-only"><img src="sun?a=1&b=2"></a>',
        '<a href="moon?a=1&b=2#gh-dark-mode-only"><img src="moon?a=1&amp;b=2"></a>',
      ].join('\n'),
    )

    expect(result).toMatch(/^<picture>/u)
    expect(result).toContain('srcset="sun?a=1&amp;b=2"')
    expect(result).toContain('srcset="moon?a=1&amp;b=2"')
  })

  it('normalizes numeric spaces and ampersands in source URLs', () => {
    let readme = [
      '<a href="sun logo.svg?a=1&amp;b=2#gh-light-mode-only">',
      '  <img src="sun&#32;logo.svg?a=1&#38;b=2">',
      '</a>',
      darkLink,
    ].join('\n')
    expect(convertReadme(readme)).toContain(
      'srcset="sun%20logo.svg?a=1&amp;b=2"',
    )
  })

  it('preserves an equivalent shared URL exactly once', () => {
    let result = convertReadme(
      [
        '<a href="/docs?a=1&b=2#gh-light-mode-only"><img src="light.svg"></a>',
        '<a href="/docs?a=1&amp;b=2#gh-dark-mode-only"><img src="dark.svg"></a>',
      ].join('\n'),
    )

    expect(result).toBe(`<a href="/docs?a=1&amp;b=2">${picture}</a>`)
  })

  it('leaves a README without theme markers unchanged', () => {
    let readme =
      '# Title\n\n<a id="logo"></a><a href="/docs"><img src="logo.svg"></a>\n'

    expect(convertReadme(readme)).toBe(readme)
  })

  it('preserves examples and only converts the live pair', () => {
    let examples = [
      'Use #gh-light-mode-only or `#gh-dark-mode-only`.',
      '````html',
      '```',
      pair,
      '```',
      '````',
      '~~~html',
      pair,
      '~~~',
      '',
      `    ${lightLink}${darkLink}`,
      '',
      `Inline: \`${lightLink}${darkLink}\``,
      '',
      `<!-- ${lightLink}${darkLink} -->`,
      '',
      `<pre><code>${lightLink}${darkLink}</code></pre>`,
      '',
    ].join('\n')

    let expected = convertReadme(pair)
    let result = convertReadme(`${examples}\n${pair}`)

    expect(result).toBe(`${examples}\n${expected}`)
  })

  it('leaves generated pictures unchanged on a second conversion', () => {
    let converted = convertReadme(pair)

    expect(convertReadme(converted)).toBe(converted)
  })

  it('ignores markers outside links and skips multiline comments', () => {
    let readme = [
      'Use #gh-light-mode-only on the light image.',
      '<a href="/docs">Documentation</a>',
      '<!--',
      lightLink,
      '-->',
    ].join('\n')

    expect(convertReadme(readme)).toBe(readme)
  })

  it.each(['~~~html', '```html', '<!--'])(
    'leaves an unfinished %s example untouched',
    start => {
      let example = [start, pair].join('\r\n')
      expect(convertReadme(example)).toBe(example)
    },
  )

  it('recognizes uppercase tags, unquoted URLs, and quoted angle brackets', () => {
    let readme = [
      '<A HREF=sun.svg#gh-light-mode-only><IMG alt="A > B" SRC=sun.svg></A>',
      '<A HREF=moon.svg#gh-dark-mode-only><IMG SRC=moon.svg></A>',
    ].join('\n')

    let result = convertReadme(readme)

    expect(result).toContain('<IMG alt="A > B" SRC=sun.svg>')
    expect(result).toContain('srcset="moon.svg"')
  })

  it('keeps the byte order mark and the surrounding text', () => {
    let title = `${byteOrderMark}# 🎁 Package\n\n`
    let expected = convertReadme(pair)
    let result = convertReadme(`${title}${pair}\nDone\n`)

    expect(result).toBe(`${title}${expected}\nDone\n`)
  })

  it('preserves the original link attributes and reads the actual src', () => {
    let result = convertReadme(
      [
        '<a title="More >" href="/docs#gh-light-mode-only" target="_blank">',
        "  <img alt='Use src=\"example.svg\"' src='sun.svg'>",
        '</a>',
        '<a',
        '  class="logo" href = \'/docs#gh-dark-mode-only\'>',
        '  <img src="moon.svg" alt="Moon">',
        '</a>',
      ].join('\n'),
    )

    expect(result).toContain('<a title="More >" href="/docs" target="_blank">')
    expect(result).toContain('srcset="sun.svg"')
    expect(result).toContain('srcset="moon.svg"')
    expect(result).toContain(
      "<img alt='Use src=\"example.svg\"' src='sun.svg'>",
    )
  })

  it('escapes URLs and keeps Windows line endings inside a wrapper', () => {
    let result = convertReadme(
      [
        '<div>',
        '<a href="/docs#gh-light-mode-only"><img src="sun?a=1&amp;b=2"></a>',
        '<a href="/docs#gh-dark-mode-only"><img src="moon"></a>',
        '</div>',
      ].join('\r\n'),
    )

    expect(result).toContain('srcset="sun?a=1&amp;b=2"')
    expect(result).toContain('<div>\r\n<a href="/docs"><picture>')
    expect(result).toContain('</picture></a>\r\n</div>')
    expect(result.replaceAll('\r\n', '')).not.toContain('\n')
  })

  it('rejects a link with a caption instead of dropping the caption', () => {
    let readme = lightLink.replace('</a>', 'Caption</a>') + darkLink
    expect(() => convertReadme(readme)).toThrow('unconverted theme images')
  })

  it('rejects image links separated by text', () => {
    let readme = [lightLink, 'Keep this text', darkLink].join('\n')
    expect(() => convertReadme(readme)).toThrow('unconverted theme images')
  })

  it.each([
    ['light', `<a href="light.svg#gh-light-mode-only"><img></a>${darkLink}`],
    ['dark', `${lightLink}<a href="dark.svg#gh-dark-mode-only"><img></a>`],
  ])('rejects a missing %s image source', (_, readme) => {
    expect(() => convertReadme(readme)).toThrow(
      'README theme images must have sources and links',
    )
  })

  it('rejects links to different destinations', () => {
    let readme = [
      '<a href="/docs#gh-light-mode-only"><img src="light.svg"></a>',
      '<a href="/blog#gh-dark-mode-only"><img src="dark.svg"></a>',
    ].join('\n')

    expect(() => convertReadme(readme)).toThrow(
      'README theme images must link to the same destination',
    )
  })

  it.each([
    ['light', lightLink],
    ['dark', darkLink],
  ])('rejects an unmatched %s image', (_, link) => {
    let readme = lightLink + darkLink + link
    expect(() => convertReadme(readme)).toThrow(
      'README contains unconverted theme images',
    )
  })
})
