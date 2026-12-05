// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import {
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises"
import {tmpdir} from "node:os"
import {basename, dirname, join, sep} from "node:path"
import {pathToFileURL} from "node:url"
import {build, type InlineConfig, type Plugin, type Rolldown} from "vite"
import {afterEach, describe, expect, it} from "vitest"

import {
  collectLibraryEntries,
  libraryEntriesPlugin,
} from "./library-entries-plugin"
import {namespaceExportsPlugin} from "./namespace-exports-plugin"

const fixtureDirs: string[] = []

async function createFixture(files: Record<string, string>): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "qui-vite-namespace-"))
  fixtureDirs.push(dir)
  for (const [path, content] of Object.entries(files)) {
    await mkdir(dirname(join(dir, path)), {recursive: true})
    await writeFile(join(dir, path), content)
  }
  return dir
}

interface BuildLibraryOptions {
  /** output entry name -> source path relative to the fixture */
  entries: Record<string, string>
  plugins?: Plugin[]
  write?: boolean
}

/**
 * Builds the fixture in library mode and returns each output chunk's code,
 * keyed by file name.
 */
async function buildLibrary(
  dir: string,
  {
    entries,
    plugins = [namespaceExportsPlugin({root: join(dir, "src")})],
    write = false,
  }: BuildLibraryOptions,
): Promise<Record<string, string>> {
  const result = await build({
    build: {
      emptyOutDir: true,
      lib: {
        entry: Object.fromEntries(
          Object.entries(entries).map(([name, path]) => [
            name,
            join(dir, path),
          ]),
        ),
        formats: ["es"],
      },
      minify: false,
      rolldownOptions: {output: {entryFileNames: "[name].js"}},
      write,
    },
    configFile: false,
    logLevel: "silent",
    plugins,
    root: dir,
  })
  const outputs = [result].flat() as Rolldown.RolldownOutput[]
  return Object.fromEntries(
    outputs
      .flatMap((output) => output.output)
      .filter((item) => item.type === "chunk")
      .map((chunk) => [chunk.fileName, chunk.code]),
  )
}

/** Bundles `app/main.js` from the fixture and returns the app's code. */
async function buildApp(dir: string): Promise<string> {
  const result = await build({
    build: {
      minify: false,
      rolldownOptions: {input: join(dir, "app/main.js")},
      write: false,
    },
    configFile: false,
    logLevel: "silent",
    root: dir,
  })
  const outputs = [result].flat() as Rolldown.RolldownOutput[]
  return outputs
    .flatMap((output) => output.output)
    .filter((item) => item.type === "chunk")
    .map((chunk) => chunk.code)
    .join("\n")
}

function importOutput(dir: string, fileName: string): Promise<any> {
  return import(pathToFileURL(join(dir, "dist", fileName)).href)
}

/** Reads every `.js` file in the fixture's `dist`, keyed by file name. */
async function readDist(dir: string): Promise<Record<string, string>> {
  const distDir = join(dir, "dist")
  const fileNames = (await readdir(distDir, {recursive: true}))
    .filter((fileName) => fileName.endsWith(".js"))
    .sort()
  return Object.fromEntries(
    await Promise.all(
      fileNames.map(async (fileName) => [
        fileName.split(sep).join("/"),
        await readFile(join(distDir, fileName), "utf8"),
      ]),
    ),
  )
}

/** Resolves when the watcher finishes its next build. */
function nextBuild(watcher: Rolldown.RolldownWatcher): Promise<void> {
  return new Promise((resolve, reject) => {
    const listener = (event: Rolldown.RolldownWatcherEvent) => {
      if (event.code === "END") {
        watcher.off("event", listener)
        resolve()
      } else if (event.code === "ERROR") {
        watcher.off("event", listener)
        reject(event.error)
      }
    }
    watcher.on("event", listener)
  })
}

/** Lets the file watchers settle between edits. */
function settle(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300))
}

afterEach(async () => {
  await Promise.all(
    fixtureDirs.splice(0).map((dir) => rm(dir, {force: true, recursive: true})),
  )
})

describe("namespaceExportsPlugin", () => {
  it("emits `export * as` targets as separate modules", async () => {
    const dir = await createFixture({
      "src/foo.ts": "export const a = 1\nexport const b = 2\n",
      "src/index.ts": 'export * as Foo from "./foo"\n',
    })

    const files = await buildLibrary(dir, {entries: {index: "src/index.ts"}})

    expect(Object.keys(files).sort()).toEqual(["foo.js", "index.js"])
    expect(files["index.js"]).toContain('import * as Foo from "./foo.js"')
    expect(files["index.js"]).not.toContain("__exportAll")
    expect(files["foo.js"]).toMatch(/export \{ a, b \}/)
  })

  it("re-exports `const` aliases of namespace imports as namespaces", async () => {
    const dir = await createFixture({
      "src/foo.ts": 'export const a = 1\nexport const b = "two"\n',
      "src/index.ts": [
        'import * as FooNamespace from "./foo"',
        "export const Foo = FooNamespace",
        "export const fooKeys: string[] = Object.keys(Foo)",
      ].join("\n"),
    })

    const files = await buildLibrary(dir, {
      entries: {index: "src/index.ts"},
      write: true,
    })

    expect(Object.keys(files).sort()).toEqual(["foo.js", "index.js"])
    expect(files["index.js"]).toMatch(/import \* as \w+ from "\.\/foo\.js"/)
    expect(files["index.js"]).not.toContain("__exportAll")

    // the alias is still usable as a local binding inside the entry
    const mod = await importOutput(dir, "index.js")
    expect({...mod.Foo}).toEqual({a: 1, b: "two"})
    expect(mod.fooKeys).toEqual(["a", "b"])
  })

  it("keeps namespaces nested in namespace modules", async () => {
    const dir = await createFixture({
      "src/deep.ts": "export const d = 1\n",
      "src/foo.ts": 'export * as Deep from "./deep"\nexport const a = 1\n',
      "src/index.ts": 'export * as Foo from "./foo"\n',
    })

    const files = await buildLibrary(dir, {entries: {index: "src/index.ts"}})

    expect(Object.keys(files).sort()).toEqual(["deep.js", "foo.js", "index.js"])
    expect(files["foo.js"]).toContain('import * as Deep from "./deep.js"')
  })

  it("mirrors source paths and emits shared namespace modules once", async () => {
    const dir = await createFixture({
      "src/a/index.ts":
        'export * as Shared from "../shared"\nexport * as Local from "./local"\n',
      "src/a/local.ts": "export const local = 1\n",
      "src/b/index.ts": 'export * as Shared from "../shared"\n',
      "src/shared.ts": "export const shared = 1\n",
    })

    const files = await buildLibrary(dir, {
      entries: {"a/index": "src/a/index.ts", "b/index": "src/b/index.ts"},
    })

    expect(Object.keys(files).sort()).toEqual([
      "a/index.js",
      "a/local.js",
      "b/index.js",
      "shared.js",
    ])
    expect(files["a/index.js"]).toContain(
      'import * as Shared from "../shared.js"',
    )
    expect(files["a/index.js"]).toContain('import * as Local from "./local.js"')
    expect(files["b/index.js"]).toContain(
      'import * as Shared from "../shared.js"',
    )
  })

  it("bundles named re-exports as usual", async () => {
    const dir = await createFixture({
      "src/index.ts": 'export {plain} from "./plain"\n',
      "src/plain.ts": "export const plain = 1\n",
    })

    const files = await buildLibrary(dir, {entries: {index: "src/index.ts"}})

    expect(Object.keys(files)).toEqual(["index.js"])
  })

  it("shares state when a namespace module is also imported directly", async () => {
    const dir = await createFixture({
      "src/actions.ts":
        'import {increment} from "./counter"\nexport const run = () => increment()\n',
      "src/counter.ts":
        "export let count = 0\nexport const increment = () => count++\n",
      "src/index.ts":
        'export * as Counter from "./counter"\nexport {run} from "./actions"\n',
    })

    await buildLibrary(dir, {entries: {index: "src/index.ts"}, write: true})

    const mod = await importOutput(dir, "index.js")
    mod.run()
    mod.run()
    expect(mod.Counter.count).toBe(2)
  })

  it("re-emits namespace modules when the plugin is reused across builds", async () => {
    // `vite build --watch` reuses the plugin instance for every rebuild
    const dir = await createFixture({
      "src/foo.ts": "export const a = 1\n",
      "src/index.ts": 'export * as Foo from "./foo"\n',
    })
    const plugins = [namespaceExportsPlugin({root: join(dir, "src")})]

    await buildLibrary(dir, {entries: {index: "src/index.ts"}, plugins})
    const files = await buildLibrary(dir, {
      entries: {index: "src/index.ts"},
      plugins,
    })

    expect(Object.keys(files).sort()).toEqual(["foo.js", "index.js"])
  })

  it("lets apps tree-shake unused namespace members", async () => {
    const dir = await createFixture({
      "app/main.js": [
        'import {Bar, Foo} from "../dist/index.js"',
        "console.log(Foo.usedFoo(), Bar.usedBar())",
      ].join("\n"),
      "src/bar.ts": [
        'export const usedBar = () => "USED_BAR"',
        'export const unusedBar = () => "UNUSED_BAR"',
      ].join("\n"),
      "src/foo.ts": [
        'export const usedFoo = () => "USED_FOO"',
        'export const unusedFoo = () => "UNUSED_FOO"',
      ].join("\n"),
      "src/index.ts": [
        'export * as Foo from "./foo"',
        'import * as BarNamespace from "./bar"',
        "export const Bar = BarNamespace",
      ].join("\n"),
    })

    // baseline: without the plugin, Rolldown ships namespaces as objects
    await buildLibrary(dir, {
      entries: {index: "src/index.ts"},
      plugins: [],
      write: true,
    })
    const withoutPlugin = await buildApp(dir)
    expect(withoutPlugin).toContain("UNUSED_FOO")
    expect(withoutPlugin).toContain("UNUSED_BAR")

    await buildLibrary(dir, {entries: {index: "src/index.ts"}, write: true})
    const withPlugin = await buildApp(dir)
    expect(withPlugin).toContain("USED_FOO")
    expect(withPlugin).toContain("USED_BAR")
    expect(withPlugin).not.toContain("UNUSED_FOO")
    expect(withPlugin).not.toContain("UNUSED_BAR")
  })
})

describe("namespaceExportsPlugin with libraryEntriesPlugin", () => {
  /** Mirrors the library configs in qualcomm-ui. */
  function libraryConfig(dir: string, {watch = false} = {}): InlineConfig {
    const srcDir = join(dir, "src")
    return {
      build: {
        emptyOutDir: false,
        lib: {entry: {}, formats: ["es"]},
        minify: false,
        rolldownOptions: {output: {entryFileNames: "[name].js"}},
        watch: watch ? {} : null,
      },
      configFile: false,
      logLevel: "silent",
      plugins: [
        libraryEntriesPlugin({
          entries: {
            collect: () => collectLibraryEntries({root: srcDir}),
            watch: {
              paths: [srcDir],
              shouldRefresh: (file) => basename(file) === "index.ts",
            },
          },
          sentinelFile: join(dir, "node_modules/.cache/qui-vite-sentinel"),
        }),
        namespaceExportsPlugin({root: srcDir}),
      ],
      root: dir,
    }
  }

  it("keeps namespaces in discovered entries", async () => {
    const dir = await createFixture({
      "src/button/index.ts": 'export * as Button from "./parts"\n',
      "src/button/parts.ts": "export const Root = 1\n",
      "src/dialog/index.ts":
        'import * as DialogNamespace from "./parts"\nexport const Dialog = DialogNamespace\n',
      "src/dialog/parts.ts": "export const Root = 2\n",
    })

    await build(libraryConfig(dir))
    const files = await readDist(dir)

    expect(Object.keys(files)).toEqual([
      "button/index.js",
      "button/parts.js",
      "dialog/index.js",
      "dialog/parts.js",
    ])
    expect(files["button/index.js"]).toContain(
      'import * as Button from "./parts.js"',
    )
    expect(files["dialog/index.js"]).toMatch(
      /import \* as \w+ from "\.\/parts\.js"/,
    )
  })

  it("re-emits namespace modules and handles new entries in watch mode", async () => {
    const dir = await createFixture({
      "src/button/index.ts": 'export * as Button from "./parts"\n',
      "src/button/parts.ts": 'export const Root = "BUTTON_V1"\n',
    })

    const watcher = (await build(
      libraryConfig(dir, {watch: true}),
    )) as Rolldown.RolldownWatcher
    try {
      await nextBuild(watcher)
      expect(Object.keys(await readDist(dir))).toEqual([
        "button/index.js",
        "button/parts.js",
      ])

      await settle()
      await writeFile(
        join(dir, "src/button/parts.ts"),
        'export const Root = "BUTTON_V2"\n',
      )
      await nextBuild(watcher)
      expect((await readDist(dir))["button/parts.js"]).toContain("BUTTON_V2")

      await settle()
      await mkdir(join(dir, "src/dialog"))
      await writeFile(
        join(dir, "src/dialog/parts.ts"),
        'export const Root = "DIALOG"\n',
      )
      await writeFile(
        join(dir, "src/dialog/index.ts"),
        'export * as Dialog from "./parts"\n',
      )
      await nextBuild(watcher)
      const files = await readDist(dir)
      expect(Object.keys(files)).toEqual([
        "button/index.js",
        "button/parts.js",
        "dialog/index.js",
        "dialog/parts.js",
      ])
      expect(files["dialog/index.js"]).toContain(
        'import * as Dialog from "./parts.js"',
      )
    } finally {
      await watcher.close()
    }
  }, 20_000)
})
