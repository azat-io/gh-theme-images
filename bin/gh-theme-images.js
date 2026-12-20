#!/usr/bin/env node

import packageJson from '../package.json' with { type: 'json' }
import { run } from '../core/index.js'

let parameters = process.argv.slice(2)
let usage = 'Usage: gh-theme-images [--help | --version]'

if (parameters.length === 0) {
  await run(process.cwd())
} else if (
  parameters.length === 1 &&
  ['--help', '-h'].includes(parameters[0])
) {
  process.stdout.write(
    `${usage}\n\nConvert theme images in the current directory's README.md in place.\n`,
  )
} else if (
  parameters.length === 1 &&
  ['--version', '-v'].includes(parameters[0])
) {
  process.stdout.write(`${packageJson.version}\n`)
} else {
  process.stderr.write(`Unexpected arguments. ${usage}\n`)
  process.exitCode = 1
}
