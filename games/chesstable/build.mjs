// Offline build for the project's named ESM imports and exports. No package install.
import { stripTypeScriptTypes } from 'node:module'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, extname } from 'node:path'
import { fileURLToPath } from 'node:url'
const base = dirname(fileURLToPath(import.meta.url))
export function bundle(entry) {
  const table = new Map()
  function visit(filename) {
    let id = extname(filename) ? filename : filename + '.ts'
    if (table.has(id)) return table.get(id).name
    let module = { name: 'unit' + table.size, source: '' }
    table.set(id, module)
    let code = readFileSync(join(base, id), 'utf8')
    if (id.endsWith('.ts')) code = stripTypeScriptTypes(code, { mode: 'transform' })
    const names = []
    code = code
      .replace(/^import\s*(?:\{([^}]+)\}\s*from\s*)?['"]([^'"]+)['"];?/gm, (_, symbols, rel) => {
        if (!symbols) return ''
        const dep = visit(join(dirname(id), rel))
        return 'const {' + symbols.replace(/\s+as\s+/g, ':') + '}=' + dep + ';'
      })
      .replace(/^export (class|function|const|let) (\w+)/gm, (_, kind, name) => {
        names.push(name)
        return kind + ' ' + name
      })
      .replace(/^export \{([^}]+)\};?/gm, (_, list) => {
        names.push(list)
        return ''
      })
      .replace(/^\/\/# sourceMappingURL=.*$/gm, '')
    table.delete(id)
    table.set(id, module)
    module.source = 'const ' + module.name + '=(()=>{\n' + code + '\nreturn {' + names.join(',') + '};})();'
    return module.name
  }
  const result = visit(entry)
  return (
    '(()=>{"use strict";\n' +
    [...table.values()].map((x) => x.source).join('\n') +
    '\nreturn ' +
    result +
    ';})()'
  )
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(join(base, 'src/index.html'), 'utf8')
  writeFileSync(
    join(base, 'Play.html'),
    html.replace('/* GAME */', () => bundle('src/main.ts')),
  )
  console.log('Built Play.html')
}
