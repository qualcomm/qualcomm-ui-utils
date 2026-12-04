// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

import {describe, expect, it} from "vitest"

import {isDepsOnlyEntry} from "./generate-release-notes.js"

describe("isDepsOnlyEntry", () => {
  it("is true when the only section is Dependency Updates", () => {
    expect(
      isDepsOnlyEntry(
        [
          "### Dependency Updates",
          "",
          "* [@qualcomm-ui/core 1.0.1](https://example.com/core#101)",
          "* [@qualcomm-ui/utils 1.2.0](https://example.com/utils#120)",
        ].join("\n"),
      ),
    ).toBe(true)
  })

  it("is false when other sections are present", () => {
    expect(
      isDepsOnlyEntry(
        [
          "### Miscellaneous Chores",
          "",
          "- update vitest",
          "",
          "### Dependency Updates",
          "",
          "- [@qualcomm-ui/core 1.0.1](https://example.com/core#101)",
        ].join("\n"),
      ),
    ).toBe(false)
  })

  it("is false when there are no sections", () => {
    expect(isDepsOnlyEntry("")).toBe(false)
  })
})
