# @qualcomm-ui/esbuild Changelog

## 2.1.0

Dec 5th, 2026

### Features

- [namespace-exports]: add plugin ([2e766f7](https://github.com/qualcomm/qualcomm-ui-utils/commit/2e766f7))

## 2.0.0

Nov 5th, 2026

### BREAKING CHANGES

- [dependencies]: omit peer and optional dependencies by default ([9b90247](https://github.com/qualcomm/qualcomm-ui-utils/commit/9b90247))

### Features

- [library-entries-plugin]: make bundle size logging opt-in and debounce watch rebuilds ([a4d7814](https://github.com/qualcomm/qualcomm-ui-utils/commit/a4d7814))

## 1.1.3

Oct 30th, 2026

### Build System

- migrate package tsconfigs to nodenext and project references ([a565528](https://github.com/qualcomm/qualcomm-ui-utils/commit/a565528))

## 1.1.2

Jun 11th, 2026

### Code Refactoring

- support NodeNext moduleResolution ([b335d31](https://github.com/qualcomm/qualcomm-ui-utils/commit/b335d31))

## 1.1.1

Jun 7th, 2026

### Miscellaneous Chores

- update vite dependencies ([901d353](https://github.com/qualcomm/qualcomm-ui-utils/commit/901d353))

## 1.1.0

Jun 3rd, 2026

### Features

- [plugin]: redesign library-entries-plugin to support built-in entry discovery ([f600cc7](https://github.com/qualcomm/qualcomm-ui-utils/commit/f600cc7))

### Performance Improvements

- [plugin]: only re-emit changed files in watch mode ([51484d4](https://github.com/qualcomm/qualcomm-ui-utils/commit/51484d4))

## 1.0.0 (2026/06/03)

- add `libraryEntriesPlugin` and related utilities for building and watching libraries from secondary entry points
