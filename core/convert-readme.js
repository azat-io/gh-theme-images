const BYTE_ORDER_MARK = String.fromCodePoint(0xfeff)
const TAG_END = /(?:[^"'<>]|"[^"]*"|'[^']*')*>/u.source
const ANCHOR = String.raw`(?<anchor><a(?=[\s>])${TAG_END})`
const IMAGE = String.raw`(?<image><img(?=[\s/>])${TAG_END})`

/**
 * Match code and comments before looking for links. Each match covers the
 * entire example so an anchor inside it can never start a conversion.
 */
const MARKUP = new RegExp(
  [
    /**
     * A quoted fence also ends when the surrounding quote ends.
     */
    /^(?<quote>(?: {0,3}>)*) {0,3}(?<fence>`{3,}|~{3,})(?![`~]).*\r?\n[\s\S]*?(?:^\k<quote> {0,3}\k<fence>[`~]*[\t ]*$|^(?!\k<quote>|\n)|(?![\s\S]))/mu
      .source,
    /^(?<!\r)(?<blank>[\t ]*\r?\n)/mu.source,
    /\\[<\\`]/u.source,
    /(?<!`)(?<ticks>`+)(?!`)(?:(?!\n[\t ]*\r?\n)[\s\S])+?(?<!`)\k<ticks>(?!`)/u
      .source,
    /<!--(?:[^-]|-(?!->))*(?:-->)?/u.source,
    /<(?<literal>code|pre|script|style)\b[^>]*>[\s\S]*?<\/\k<literal>\s*>/iu
      .source,
    String.raw`${ANCHOR}(?:\s*${IMAGE}\s*</a\s*>)?`,
    String.raw`(?<=^ {0,3})(?<block><[a-z][\w-]*(?=[\s>])${TAG_END})`,
  ].join('|'),
  'gimu',
)

const ATTRIBUTE =
  /\s(?<name>[\w\-.:]+)\s*=\s*(?<value>"[^"]*"|'[^']*'|[^\s"'<=>`]+)/gu
const THEME_SUFFIX = /#gh-(?<theme>dark|light)-mode-only$/u
const INDENTED_CODE = /^(?: {0,3}>)*(?: {4}|\t)/u

/**
 * Replace adjacent image pairs, preserving all other Markdown verbatim.
 *
 * @param {string} input - Original Markdown from the repository.
 * @returns {string} The Markdown to publish with the package.
 */
export function convertReadme(input) {
  if (!input.includes('#gh-')) {
    return input
  }

  let result = input.startsWith(BYTE_ORDER_MARK) ? BYTE_ORDER_MARK : ''
  let readme = input.slice(result.length)
  let images = [...themeImages(readme)]
  let offset = 0

  for (let index = 0; index < images.length; index += 2) {
    let light = images[index]
    let dark = images[index + 1]
    if (
      light.theme !== 'light' ||
      dark?.theme !== 'dark' ||
      !adjacent(readme, light, dark)
    ) {
      throw new Error('README contains unconverted theme images')
    }
    result += readme.slice(offset, light.start) + picture(light, dark)
    offset = dark.end
  }
  return result + readme.slice(offset)
}

function* themeImages(readme) {
  let inHtml = false
  for (let match of readme.matchAll(MARKUP)) {
    let { anchor, image, block, blank } = match.groups
    /**
     * Indentation inside an HTML block is formatting until the next blank line.
     */
    if (block || blank) {
      inHtml = Boolean(block)
    }
    if (!anchor) {
      continue
    }
    let line = readme.lastIndexOf('\n', match.index) + 1
    if (!inHtml && INDENTED_CODE.test(readme.slice(line, match.index))) {
      continue
    }

    let link = attribute(anchor, 'href')
    let suffix = THEME_SUFFIX.exec(link.value)
    if (!suffix) {
      continue
    }

    if (!image) {
      throw new Error('README contains unconverted theme images')
    }

    let href = link.value.slice(0, suffix.index)
    let source = attribute(image, 'src').value
    if (!source || !href) {
      throw new Error('README theme images must have sources and links')
    }

    yield {
      anchor: [
        anchor.slice(0, link.start),
        `href="${href}"`,
        anchor.slice(link.end),
      ].join(''),
      end: match.index + match[0].length,
      theme: suffix.groups.theme,
      start: match.index,
      source,
      image,
      href,
    }
  }
}

function picture(light, dark) {
  let direct = light.href === light.source && dark.href === dark.source
  if (!direct && light.href !== dark.href) {
    throw new Error('README theme images must link to the same destination')
  }

  /**
   * A standalone opening tag starts an HTML block in Markdown. Keep the entire
   * picture inline so it also works in headings, lists and quotes.
   */
  let html = [
    '<picture>',
    `<source srcset="${light.source}" media="(prefers-color-scheme: light)" />`,
    `<source srcset="${dark.source}" media="(prefers-color-scheme: dark)" />`,
    inlineTag(light.image),
    '</picture>',
  ].join('')

  return direct ? html : `${inlineTag(light.anchor)}${html}</a>`
}

function attribute(tag, name) {
  for (let match of tag.matchAll(ATTRIBUTE)) {
    if (match.groups.name.toLowerCase() === name) {
      return {
        value: normalizeUrl(match.groups.value.replaceAll(/^["']|["']$/gu, '')),
        end: match.index + match[0].length,
        start: match.index + 1,
      }
    }
  }
  return { value: '', start: 0, end: 0 }
}

function adjacent(readme, light, dark) {
  let gap = readme.slice(light.end, dark.start)
  if (!gap.trim()) {
    return true
  }
  let line = readme.lastIndexOf('\n', light.start) + 1
  let prefix = readme.slice(line, light.start)
  return /^\s*\n(?: {0,3}>)+[\t ]*$/u.test(gap) && gap.trim() === prefix.trim()
}

function normalizeUrl(value) {
  return value
    .replaceAll(/ |&#(?:0*32|x0*20);/giu, '%20')
    .replaceAll(/&(?:AMP|#0*38|#[Xx]0*26);/gu, '&amp;')
    .replaceAll(/&(?!(?:#\d+|#x[\da-f]+|[a-z][\da-z]*);)/giu, '&amp;')
    .replaceAll('"', '&quot;')
}

function inlineTag(tag) {
  return tag.replaceAll(/"[^"]*"|'[^']*'|\s+/gu, part =>
    part.trim() ? part.replaceAll(/\r\n?|\n/gu, '&#10;') : ' ',
  )
}
