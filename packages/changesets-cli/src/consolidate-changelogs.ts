// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import dayjs from "dayjs"
import advancedFormat from "dayjs/plugin/advancedFormat.js"
import {execSync} from "node:child_process"
import {readFile, writeFile} from "node:fs/promises"

dayjs.extend(advancedFormat)

const DATE_FORMAT = "MMM Do, YYYY"

/**
 * Display order for changelog sections. Sections that aren't listed here are
 * placed after the known sections and before the miscellaneous ones, in the
 * order they first appear.
 */
const SECTION_ORDER = [
  "BREAKING CHANGES",
  "Features",
  "Bug Fixes",
  "Performance Improvements",
  "Reverts",
  "Code Refactoring",
  "Documentation",
  "Styles",
  "Tests",
  "Build System",
  "Continuous Integration",
  "Miscellaneous",
  "Miscellaneous Chores",
  "Dependency Updates",
]

const UNKNOWN_SECTION_RANK = SECTION_ORDER.indexOf("Miscellaneous") - 0.5

function getSectionRank(sectionHeading: string): number {
  const rank = SECTION_ORDER.indexOf(
    sectionHeading.replace(/^###\s+/, "").trim(),
  )
  return rank === -1 ? UNKNOWN_SECTION_RANK : rank
}

export function getChangedChangelogs(): string[] {
  try {
    const output = execSync("git diff --name-only HEAD", {
      encoding: "utf-8",
    }).trim()

    const changedFiles = output.split("\n").filter(Boolean)
    return changedFiles.filter((file) => file.endsWith("CHANGELOG.md"))
  } catch {
    console.error("Failed to get changed files from git diff")
    process.exit(1)
  }
}

/**
 * Trims list items while preserving indented continuation lines (e.g. markdown
 * descriptions nested under a bullet) and the blank lines that separate them.
 */
function normalizeSectionLines(lines: string[]): string[] {
  const result: string[] = []
  let pendingBlank = false
  let previousIsContinuation = false

  for (const line of lines) {
    if (!line.trim()) {
      pendingBlank = result.length > 0
      continue
    }

    const isContinuation = /^\s/.test(line)
    if (pendingBlank && (isContinuation || previousIsContinuation)) {
      result.push("")
    }
    pendingBlank = false
    previousIsContinuation = isContinuation
    result.push(isContinuation ? line.trimEnd() : line.trim())
  }

  return result
}

export async function consolidateChangelog(
  changelogPath: string,
): Promise<void> {
  const changelog = await readFile(changelogPath, "utf-8")
  const lines = changelog.split("\n")

  const firstReleaseIndex = lines.findIndex((line) => line.startsWith("## "))
  if (firstReleaseIndex === -1) {
    return
  }

  const secondReleaseIndex = lines.findIndex(
    (line, i) => i > firstReleaseIndex && line.startsWith("## "),
  )

  const endIndex = secondReleaseIndex === -1 ? lines.length : secondReleaseIndex

  const before = lines.slice(0, firstReleaseIndex)
  const releaseLines = lines.slice(firstReleaseIndex, endIndex)
  const after = lines.slice(endIndex)

  const sections = new Map<string, string[]>()
  let versionLine = ""
  let dateLine = ""
  let currentSection = ""

  for (const line of releaseLines) {
    if (line.startsWith("## ")) {
      const dateMatch = line.match(/\((\d{4}\/\d{2}\/\d{2})\)/)
      if (dateMatch) {
        versionLine = line.replace(` (${dateMatch[1]})`, "")
        dateLine = dayjs(dateMatch[1]).format(DATE_FORMAT)
      } else {
        versionLine = line
        dateLine = dayjs().format(DATE_FORMAT)
      }
      continue
    }

    if (
      line.startsWith("### Patch Changes") ||
      line.startsWith("### Minor Changes") ||
      line.startsWith("### Major Changes")
    ) {
      continue
    }

    if (line.startsWith("### ")) {
      currentSection = line
      if (!sections.has(currentSection)) {
        sections.set(currentSection, [])
      }
      continue
    }

    if (currentSection) {
      sections.get(currentSection)?.push(line)
    }
  }

  const output: string[] = []
  output.push(versionLine)
  output.push("")
  output.push(dateLine)
  output.push("")

  // Array.prototype.sort is stable, so sections with the same rank keep the
  // order in which they first appeared.
  const sortedSections = [...sections].sort(
    ([a], [b]) => getSectionRank(a) - getSectionRank(b),
  )

  for (const [section, items] of sortedSections) {
    const sectionLines = normalizeSectionLines(items)
    if (sectionLines.length === 0) {
      continue
    }
    output.push(section)
    output.push("")
    output.push(...sectionLines)
    output.push("")
  }

  const result = [...before, ...output, ...after].join("\n")
  await writeFile(changelogPath, result)
}

export async function consolidateChangelogs(): Promise<void> {
  const changedChangelogs = getChangedChangelogs()

  if (changedChangelogs.length === 0) {
    console.log("No changelogs changed")
    return
  }

  console.log(`Consolidating ${changedChangelogs.length} changelog(s)...`)

  for (const changelogPath of changedChangelogs) {
    console.log(`  - ${changelogPath}`)
    await consolidateChangelog(changelogPath)
  }

  console.log("Done")
}
