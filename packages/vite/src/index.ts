// Copyright (c) Qualcomm Technologies, Inc. and/or its subsidiaries.
// SPDX-License-Identifier: BSD-3-Clause-Clear

export {
  collectLibraryEntries,
  libraryEntriesPlugin,
  type CustomLibraryEntriesOptions,
  type DiscoveredLibraryEntriesOptions,
  type LibraryEntriesOptions,
  type LibraryEntriesPluginOptions,
} from "./plugins/library-entries-plugin.js"
export {
  namespaceExportsPlugin,
  type NamespaceExportsPluginOptions,
} from "./plugins/namespace-exports-plugin.js"
export {useClientPlugin} from "./plugins/use-client-plugin.js"
export {
  collectFolders,
  dependenciesToExternal,
  getArg,
  hasArg,
  packagesToExternal,
} from "./utils.js"
