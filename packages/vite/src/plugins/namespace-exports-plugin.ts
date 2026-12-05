// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import {posix, relative, resolve, sep} from "node:path"
import type {Plugin, Rolldown} from "vite"

type Program = ReturnType<Rolldown.PluginContext["parse"]>

export interface NamespaceExportsPluginOptions {
  /**
   * Library source root. Output paths mirror module paths relative to this
   * directory, e.g. `src/skeleton/foo.ts` -> `dist/skeleton/foo.js`.
   *
   * @default "./src"
   */
  root?: string
}

/**
 * Keeps namespace exports in library entries as real ES module namespaces, so
 * apps can drop the members they don't use.
 *
 * Rolldown turns `export * as Foo from "./foo.js"` in a library entry into an
 * `__exportAll({...})` object, and apps can't tree-shake an object's
 * properties. This plugin emits `./foo.js` as its own file and keeps the
 * entry's import of it external, so the published entry contains
 * `import * as Foo from "./foo.js"`.
 *
 * Limitations:
 *
 * - Each entry must be written to the output folder that mirrors its source
 *   folder, e.g. `src/button/index.ts` -> `dist/button/index.js`. The plugin
 *   computes the namespace import paths from the source layout, and Rolldown
 *   leaves external imports untouched. An entry moved to another folder, for
 *   example with `libraryEntriesPlugin`'s `name` option, imports files that
 *   don't exist. `libraryEntriesPlugin`'s default naming is safe.
 * - ES module output only. The namespace modules are always emitted as ES
 *   modules, so a CJS entry would `require()` an ES module.
 */
export function namespaceExportsPlugin({
  root = "./src",
}: NamespaceExportsPluginOptions = {}): Plugin {
  const srcRoot = resolve(root)
  /** entry id -> relative specifiers it imports or re-exports as a namespace */
  const namespaceSpecifiers = new Map<string, Set<string>>()
  const emittedFileNames = new Set<string>()
  const entryIds = new Set<string>()

  const toOutputPath = (id: string) =>
    relative(srcRoot, id)
      .split(sep)
      .join("/")
      .replace(/\.[cm]?[jt]sx?$/, ".js")

  return {
    apply: "build",

    /**
     * Watch mode reuses this plugin for every rebuild, so state from the
     * previous build would skip re-emitting the namespace modules.
     */
    buildStart() {
      emittedFileNames.clear()
      entryIds.clear()
      namespaceSpecifiers.clear()
    },

    name: "qui:namespace-exports",

    /**
     * `order: "pre"` so this runs before Vite's own resolver, which would
     * otherwise resolve (and bundle) the namespace module first.
     */
    resolveId: {
      async handler(source, importer, options) {
        if (options.isEntry) {
          const resolved = await this.resolve(source, importer, {
            ...options,
            skipSelf: true,
          })
          if (resolved && !resolved.external) {
            entryIds.add(resolved.id)
          }
          return resolved
        }
        if (!importer || !namespaceSpecifiers.get(importer)?.has(source)) {
          return null
        }
        const resolved = await this.resolve(source, importer, {skipSelf: true})
        if (!resolved || resolved.external) {
          return null
        }
        const fileName = toOutputPath(resolved.id)
        if (!emittedFileNames.has(fileName)) {
          emittedFileNames.add(fileName)
          this.emitFile({
            fileName,
            id: resolved.id,
            preserveSignature: "strict",
            type: "chunk",
          })
        }
        const specifier = posix.relative(
          posix.dirname(toOutputPath(importer)),
          fileName,
        )
        return {
          external: true,
          id: specifier.startsWith(".") ? specifier : `./${specifier}`,
        }
      },
      order: "pre",
    },

    /**
     * `order: "post"` so the entry is plain JS by the time it's parsed.
     */
    transform: {
      handler(code, id) {
        if (!entryIds.has(id)) {
          return null
        }
        const program = this.parse(code)
        const namespaceLocals = new Set<string>()
        const specifiers = new Set<string>()

        for (const node of program.body) {
          if (
            node.type === "ImportDeclaration" &&
            node.source.value.startsWith(".")
          ) {
            for (const specifier of node.specifiers) {
              if (specifier.type === "ImportNamespaceSpecifier") {
                namespaceLocals.add(specifier.local.name)
                specifiers.add(node.source.value)
              }
            }
          } else if (
            node.type === "ExportAllDeclaration" &&
            node.exported &&
            node.source.value.startsWith(".")
          ) {
            specifiers.add(node.source.value)
          }
        }
        if (specifiers.size) {
          namespaceSpecifiers.set(id, specifiers)
        }
        return rewriteNamespaceAliases(code, program, namespaceLocals)
      },
      order: "post",
    },
  }
}

/**
 * `export const Foo = FooNamespace` -> `export {FooNamespace as Foo}`. Bundlers
 * don't treat a `const` alias of a namespace as a namespace.
 */
function rewriteNamespaceAliases(
  code: string,
  program: Program,
  namespaceLocals: Set<string>,
): {code: string; map: null} | null {
  const edits: {end: number; start: number; text: string}[] = []
  for (const node of program.body) {
    if (
      node.type !== "ExportNamedDeclaration" ||
      node.declaration?.type !== "VariableDeclaration" ||
      node.declaration.kind !== "const" ||
      node.declaration.declarations.length !== 1
    ) {
      continue
    }
    const [declarator] = node.declaration.declarations
    if (
      declarator.id.type === "Identifier" &&
      declarator.init?.type === "Identifier" &&
      namespaceLocals.has(declarator.init.name)
    ) {
      const alias = declarator.id.name
      const ns = declarator.init.name
      edits.push({
        end: node.end,
        start: node.start,
        // single line, so the following lines keep their sourcemap positions
        text: `const ${alias} = ${ns}; export { ${ns} as ${alias} };`,
      })
    }
  }
  if (!edits.length) {
    return null
  }
  let out = code
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end)
  }
  return {code: out, map: null}
}
