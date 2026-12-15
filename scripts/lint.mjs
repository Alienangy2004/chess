// scripts/lint.mjs
// Verificador estático de calidad, sintaxis TypeScript/Vue SFC y reglas de seguridad básicas.

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { transformSync } from 'esbuild'
import { parse as parseSFC, compileScript, compileTemplate } from '@vue/compiler-sfc'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '..')

const TARGET_DIRS = ['app', 'server', 'shared', 'scripts', 'tests']
const ROOT_FILES = ['nuxt.config.ts', 'server.js']
const IGNORE_DIRS = new Set(['node_modules', '.nuxt', '.output', '.git', 'dist'])

function collectFiles(dir, result = []) {
  if (!fs.existsSync(dir)) return result
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (IGNORE_DIRS.has(entry.name)) continue
    const fullPath = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      collectFiles(fullPath, result)
    } else if (/\.(ts|js|mjs|vue)$/.test(entry.name)) {
      result.push(fullPath)
    }
  }
  return result
}

const errors = []
const warnings = []

const SECURITY_CHECKS = [
  {
    name: 'no-eval',
    regex: /\beval\s*\(/,
    message: 'Uso prohibido de eval()'
  },
  {
    name: 'no-v-html',
    regex: /\bv-html\b/,
    message: 'Evita v-html para prevenir XSS'
  },
  {
    name: 'no-cors-wildcard',
    regex: /origin\s*:\s*['"]\*['"]/,
    message: 'Evita CORS wildcard ("*") en servidores de producción',
    skipPaths: [/scripts[\\/]lint\.mjs$/]
  }
]

function runSecurityChecks(filePath, content) {
  const rel = path.relative(rootDir, filePath)
  if (/scripts[\\/]lint\.mjs$/.test(rel)) return
  for (const check of SECURITY_CHECKS) {
    if (check.skipPaths?.some(re => re.test(rel))) continue
    if (check.regex.test(content)) {
      warnings.push(`[${check.name}] ${rel}: ${check.message}`)
    }
  }
}

function lintVueFile(filePath, source) {
  const rel = path.relative(rootDir, filePath)
  const { descriptor, errors: parseErrors } = parseSFC(source, { filename: rel })
  for (const err of parseErrors) {
    errors.push(`[vue-parse] ${rel}: ${err.message}`)
  }
  if (parseErrors.length > 0) return

  if (descriptor.script || descriptor.scriptSetup) {
    try {
      const compiled = compileScript(descriptor, {
        id: rel.replace(/[^a-zA-Z0-9]/g, '_')
      })
      const lang = compiled.lang === 'ts' ? 'ts' : 'js'
      transformSync(compiled.content, { loader: lang, sourcefile: rel })
    } catch (err) {
      errors.push(`[vue-script] ${rel}: ${err.message}`)
    }
  }

  if (descriptor.template) {
    const tpl = compileTemplate({
      source: descriptor.template.content,
      filename: rel,
      id: rel.replace(/[^a-zA-Z0-9]/g, '_')
    })
    for (const err of tpl.errors) {
      errors.push(`[vue-template] ${rel}: ${typeof err === 'string' ? err : err.message}`)
    }
  }
}

function lintScriptFile(filePath, source) {
  const rel = path.relative(rootDir, filePath)
  const loader = filePath.endsWith('.ts') ? 'ts' : 'js'
  try {
    transformSync(source, { loader, sourcefile: rel, target: 'es2022' })
  } catch (err) {
    errors.push(`[syntax] ${rel}: ${err.message}`)
  }
}

const files = []
for (const dir of TARGET_DIRS) {
  collectFiles(path.join(rootDir, dir), files)
}
for (const f of ROOT_FILES) {
  const full = path.join(rootDir, f)
  if (fs.existsSync(full)) files.push(full)
}

for (const filePath of files) {
  const content = fs.readFileSync(filePath, 'utf8')
  runSecurityChecks(filePath, content)
  if (filePath.endsWith('.vue')) {
    lintVueFile(filePath, content)
  } else {
    lintScriptFile(filePath, content)
  }
}

console.log(`[lint] Analizados ${files.length} archivos.`)
if (warnings.length > 0) {
  console.warn(`[lint] ${warnings.length} advertencia(s):`)
  for (const w of warnings) console.warn(`  ⚠ ${w}`)
}
if (errors.length > 0) {
  console.error(`[lint] ${errors.length} error(es):`)
  for (const e of errors) console.error(`  ✖ ${e}`)
  process.exit(1)
}
console.log('[lint] OK — Sin errores de sintaxis ni compilación SFC.')
