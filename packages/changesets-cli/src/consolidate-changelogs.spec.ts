// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import {mkdtemp, readFile, rm, writeFile} from "node:fs/promises"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {afterEach, beforeEach, describe, expect, it} from "vitest"

import {consolidateChangelog} from "./consolidate-changelogs.js"

describe("consolidateChangelog", () => {
  let dir: string

  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), "consolidate-changelog-"))
  })

  afterEach(async () => {
    await rm(dir, {force: true, recursive: true})
  })

  async function consolidate(content: string) {
    const changelogPath = join(dir, "CHANGELOG.md")
    await writeFile(changelogPath, content)
    await consolidateChangelog(changelogPath)
    return readFile(changelogPath, "utf-8")
  }

  it("merges sections and preserves nested descriptions", async () => {
    const result = await consolidate(
      [
        "# @qualcomm-ui/foo Changelog",
        "",
        "## 1.1.0 (2026/11/06)",
        "",
        "### Minor Changes",
        "",
        "### Features",
        "",
        "- add size prop",
        "",
        "  Supports **sm** and **md**.",
        "",
        "  ```tsx",
        "  <Button size='sm' />",
        "",
        "  <Button size='md' />",
        "  ```",
        "",
        "### Patch Changes",
        "",
        "### Bug Fixes",
        "",
        "- handle empty input",
        "",
        "### Features",
        "",
        "- add variant prop",
        "",
        "## 1.0.0",
        "",
      ].join("\n"),
    )

    expect(result).toBe(
      [
        "# @qualcomm-ui/foo Changelog",
        "",
        "## 1.1.0",
        "",
        "Nov 6th, 2026",
        "",
        "### Features",
        "",
        "- add size prop",
        "",
        "  Supports **sm** and **md**.",
        "",
        "  ```tsx",
        "  <Button size='sm' />",
        "",
        "  <Button size='md' />",
        "  ```",
        "",
        "- add variant prop",
        "",
        "### Bug Fixes",
        "",
        "- handle empty input",
        "",
        "## 1.0.0",
        "",
      ].join("\n"),
    )
  })

  it("sorts sections in a fixed order with dependency updates last", async () => {
    const result = await consolidate(
      [
        "# @qualcomm-ui/foo Changelog",
        "",
        "## 1.1.0 (2026/12/02)",
        "",
        "### Minor Changes",
        "",
        "### Features",
        "",
        "- add lazyMount",
        "",
        "### Patch Changes",
        "",
        "### Miscellaneous Chores",
        "",
        "- update vitest",
        "",
        "### Tests",
        "",
        "- cover controlled value sync",
        "",
        "### Custom Section",
        "",
        "- something custom",
        "",
        "### Bug Fixes",
        "",
        "- handle empty input",
        "",
        "### Dependency Updates",
        "- [@qualcomm-ui/core 1.0.1](https://example.com/core#101)",
        "- [@qualcomm-ui/utils 1.2.0](https://example.com/utils#120)",
        "",
        "### BREAKING CHANGES",
        "",
        "- remove legacy prop",
        "",
      ].join("\n"),
    )

    expect(result).toBe(
      [
        "# @qualcomm-ui/foo Changelog",
        "",
        "## 1.1.0",
        "",
        "Dec 2nd, 2026",
        "",
        "### BREAKING CHANGES",
        "",
        "- remove legacy prop",
        "",
        "### Features",
        "",
        "- add lazyMount",
        "",
        "### Bug Fixes",
        "",
        "- handle empty input",
        "",
        "### Tests",
        "",
        "- cover controlled value sync",
        "",
        "### Custom Section",
        "",
        "- something custom",
        "",
        "### Miscellaneous Chores",
        "",
        "- update vitest",
        "",
        "### Dependency Updates",
        "",
        "- [@qualcomm-ui/core 1.0.1](https://example.com/core#101)",
        "- [@qualcomm-ui/utils 1.2.0](https://example.com/utils#120)",
        "",
      ].join("\n"),
    )
  })
})
