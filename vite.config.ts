import { readFileSync, writeFileSync } from 'node:fs'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** Writes the list of built files into the service worker. Fonts for other alphabets load only if needed. */
const offline = (): Plugin => ({
  name: 'offline',
  apply: 'build',
  writeBundle({ dir }, bundle) {
    const built = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !/-(latin-ext|vietnamese|cyrillic|greek)/.test(f))
    const files = ['./', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', ...built]
    const path = `${dir}/sw.js`, code = readFileSync(path, 'utf8')
    if (!code.includes('const FILES = []')) this.error('sw.js has no file list to fill in')
    writeFileSync(path, code.replace('const FILES = []', `const FILES = ${JSON.stringify(files)}`))
  },
})

// Relative base so the build works under any GitHub Pages path.
export default defineConfig({ base: './', plugins: [react(), offline()] })
