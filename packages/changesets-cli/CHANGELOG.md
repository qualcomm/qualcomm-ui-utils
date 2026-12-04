# @qualcomm-ui/changesets-cli Changelog

## 3.4.1

Dec 4th, 2026

### Code Refactoring

- [changelogs]: list updated workspace dependencies in their own section, sorted last ([22d98af](https://github.com/qualcomm/qualcomm-ui-utils/commit/22d98af))
- [changelogs]: use static section order ([ed9bacd](https://github.com/qualcomm/qualcomm-ui-utils/commit/ed9bacd))

## 3.4.0

Dec 4th, 2026

### Features

- [changelog-formatter]: hard link to updated workspace dependencies ([f1a9cf3](https://github.com/qualcomm/qualcomm-ui-utils/commit/f1a9cf3))

## 3.3.0

Nov 12th, 2026

### Features

- use configured npm registry resolution ([c1b0d2b](https://github.com/qualcomm/qualcomm-ui-utils/commit/c1b0d2b))

## 3.2.0

Nov 6th, 2026

### Features

- [changelog-formatter]: render changeset body as nested markdown ([96775c5](https://github.com/qualcomm/qualcomm-ui-utils/commit/96775c5))

## 3.1.0

Oct 30th, 2026

### Features

- support `@deprecated in next-release` in jsdoc tag updater ([6fc033d](https://github.com/qualcomm/qualcomm-ui-utils/commit/6fc033d))

### Build System

- migrate package tsconfigs to nodenext and project references ([a565528](https://github.com/qualcomm/qualcomm-ui-utils/commit/a565528))

## 3.0.0

Aug 18th, 2026

### BREAKING CHANGES

- add missing peerDependencies ([a89b552](https://github.com/qualcomm/qualcomm-ui-utils/commit/a89b552))

## 2.2.0

Aug 16th, 2026

### Features

- add configurable commit message ignore pattern ([484ed94](https://github.com/qualcomm/qualcomm-ui-utils/commit/484ed94))

## 2.1.0

Jul 8th, 2026

### Features

- ignore skipped commits ([cc6ca92](https://github.com/qualcomm/qualcomm-ui-utils/commit/cc6ca92))

## 2.0.1

Jun 11th, 2026

### Code Refactoring

- support NodeNext moduleResolution ([b335d31](https://github.com/qualcomm/qualcomm-ui-utils/commit/b335d31))

## 2.0.0

Jun 7th, 2026

### BREAKING CHANGES

- use esm for cli ([28eb3e8](https://github.com/qualcomm/qualcomm-ui-utils/commit/28eb3e8))

### Code Refactoring

- [create-github-releases]: remove chalk dependency ([984c25e](https://github.com/qualcomm/qualcomm-ui-utils/commit/984c25e))

## 1.2.1

Jun 7th, 2026

### Miscellaneous Chores

- migrate to vite bundler ([4899c95](https://github.com/qualcomm/qualcomm-ui-utils/commit/4899c95))

## 1.2.0

Jun 4th, 2026

### Features

- [changelog-formatter]: add updated package version information to release line ([3d95168](https://github.com/qualcomm/qualcomm-ui-utils/commit/3d95168))

## 1.1.0

May 14th, 2026

### Features

- [jsdoc]: add since tag placeholder replacement ([7233508](https://github.com/qualcomm/qualcomm-ui-utils/commit/7233508))

## 1.0.4

Apr 29th, 2026

### Bug Fixes

- [github-releases]: fix release version identification ([91c1914](https://github.com/qualcomm/qualcomm-ui-utils/commit/91c1914))

## 1.0.3

Apr 22nd, 2026

### Bug Fixes

- [changesets-cli]: normalize windows paths in changelog and package resolution ([8ea7dc9](https://github.com/qualcomm/qualcomm-ui-utils/commit/8ea7dc9))

## 1.0.2

Apr 11th, 2026

### Code Refactoring

- [changesets-cli]: replace --from-release-tags with --commit-sha option ([440fa24](https://github.com/qualcomm/qualcomm-ui-utils/commit/440fa24))
- [changesets-cli]: rename diff functions for clarity ([440fa24](https://github.com/qualcomm/qualcomm-ui-utils/commit/440fa24))

### Documentation

- [changesets-cli]: update readme with new --commit-sha option ([440fa24](https://github.com/qualcomm/qualcomm-ui-utils/commit/440fa24))

## 1.0.1

Apr 6th, 2026

### Bug Fixes

- [cli]: bundle changesets to fix cjs error ([6ef6fc8](https://github.com/qualcomm/qualcomm-ui-utils/commit/6ef6fc8))

## 1.0.0

Apr 6th, 2026

### Features

- Initial release
