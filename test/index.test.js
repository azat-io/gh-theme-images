import { writeFile, readFile, mkdtemp, rm } from 'node:fs/promises'
import { beforeEach, describe, expect, it } from 'vitest'
import { spawnSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import packageJson from '../package.json' with { type: 'json' }
import { run } from '../core/index.js'

describe('gh-theme-images', () => {
  let directory
  let images = [
    '<a href="light.svg#gh-light-mode-only"><img src="light.svg"></a>',
    '<a href="dark.svg#gh-dark-mode-only"><img src="dark.svg"></a>',
  ].join('\n')

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'gh-theme-images-'))
    return () => rm(directory, { recursive: true, force: true })
  })

  it('reports a missing README', async () => {
    await expect(run(directory)).rejects.toThrow('No README.md found')
  })

  it.each(['readme.md', 'README.md', 'ReadMe.MD'])(
    'converts %s in the package directory',
    async name => {
      let file = join(directory, name)
      await writeFile(file, images)

      await run(directory)

      await expect(readFile(file, 'utf8')).resolves.toContain('<picture>')
    },
  )

  it('leaves a plain README unchanged', async () => {
    let file = join(directory, 'readme.md')
    let original = '# Hello\n'
    await writeFile(file, original)

    await run(directory)

    await expect(readFile(file, 'utf8')).resolves.toBe(original)
  })

  it('preserves the original file if any image is unmatched', async () => {
    let file = join(directory, 'readme.md')
    let original = `${images}\n<a href="logo.svg#gh-light-mode-only"><img src="logo.svg"></a>`
    await writeFile(file, original)

    await expect(run(directory)).rejects.toThrow('unconverted theme images')
    await expect(readFile(file, 'utf8')).resolves.toBe(original)
  })

  describe('CLI', () => {
    function cli(...parameters) {
      let executable = join(import.meta.dirname, '../bin/gh-theme-images.js')
      return spawnSync(process.execPath, [executable, ...parameters], {
        encoding: 'utf8',
        cwd: directory,
      })
    }

    it('converts the working directory README with no arguments', async () => {
      let file = join(directory, 'README.md')
      await writeFile(file, images)

      expect(cli().status).toBe(0)
      await expect(readFile(file, 'utf8')).resolves.toContain('<picture>')
    })

    it.each([
      ['--help', 'Usage: gh-theme-images'],
      ['-h', 'Usage: gh-theme-images'],
      ['--version', packageJson.version],
      ['-v', packageJson.version],
    ])('prints %s without converting anything', async (flag, expected) => {
      let file = join(directory, 'README.md')
      await writeFile(file, images)

      let result = cli(flag)

      expect(result.status).toBe(0)
      expect(result.stdout).toContain(expected)
      await expect(readFile(file, 'utf8')).resolves.toBe(images)
    })

    it.each([['wrong.md'], ['--unknown'], ['--help', 'file.md']])(
      'rejects unexpected arguments starting with %s',
      async (...parameters) => {
        let file = join(directory, 'README.md')
        await writeFile(file, images)

        let result = cli(...parameters)

        expect(result.status).toBe(1)
        expect(result.stderr).toContain('Usage: gh-theme-images')
        await expect(readFile(file, 'utf8')).resolves.toBe(images)
      },
    )
  })
})
