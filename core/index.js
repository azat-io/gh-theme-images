import { writeFile, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'

import { convertReadme } from './convert-readme.js'

/**
 * Prepare the README in the directory being published.
 *
 * @param {string} directory - Package directory containing the README.
 */
export async function run(directory) {
  let files = await readdir(directory)
  let name = files.find(file => file.toLowerCase() === 'readme.md')
  if (!name) {
    throw new Error(`No README.md found in ${directory}`)
  }

  let path = join(directory, name)
  let readme = await readFile(path, 'utf8')
  let converted = convertReadme(readme)
  if (converted !== readme) {
    await writeFile(path, converted)
  }
}
