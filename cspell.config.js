import { defineConfig } from 'cspell'

export default defineConfig({
  words: [
    'azat',
    'changelogen',
    'changelogithub',
    'mootant',
    'npmx',
    'todoctor',
  ],
  ignorePaths: ['.github', 'changelog.md', 'license', 'pnpm-lock.yaml'],
  dictionaries: ['css', 'html', 'node', 'npm', 'javascript'],
  useGitignore: true,
  language: 'en',
})
