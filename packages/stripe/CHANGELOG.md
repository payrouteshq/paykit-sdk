# @paykit-sdk/stripe

## 1.3.4

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 1.3.3

### Patch Changes

- a9f7b4a: chore: expose the http client on API providers

## 1.3.2

### Patch Changes

- b93ba18: chore: bump versions

## 1.3.1

### Patch Changes

- 71f9719: feat: added integrations for chapa payment provider and more improvements

## 1.3.0

### Minor Changes

- c9ea9eb: chore: bump provider versions and tighten core peer dependency range to ^1.2.3

## 1.1.105

### Patch Changes

- 1c727ff: fix: make webhooksecret and customer phone nullable, medusa adapter improvements and more
- Updated dependencies [1c727ff]
  - @paykit-sdk/core@1.1.103

## 1.1.104

### Patch Changes

- ee8c374: feat: improved gopay apis
- Updated dependencies [ee8c374]
  - @paykit-sdk/core@1.1.102

## 1.1.98

### Patch Changes

- 66e4462: chore: stabilized polar provider
- Updated dependencies [66e4462]
  - @paykit-sdk/core@1.1.98

## 1.1.97

### Patch Changes

- c9d4656: chore: sixth attempt of testing automated publishing
- Updated dependencies [c9d4656]
  - @paykit-sdk/core@1.1.97

## 1.1.96

### Patch Changes

- a470047: chore: fifth attempt of testing automated publishing
- Updated dependencies [a470047]
  - @paykit-sdk/core@1.1.96

## 1.1.95

### Patch Changes

- 13c1a4d: chore: fourth attempt of testing automated publishing
- Updated dependencies [13c1a4d]
  - @paykit-sdk/core@1.1.95

## 1.1.94

### Patch Changes

- 084f946: chore: third attempt of testing automated publishing
- Updated dependencies [084f946]
  - @paykit-sdk/core@1.1.94

## 1.1.93

### Patch Changes

- 3637d2d: feat: added changeset
- Updated dependencies [3637d2d]
  - @paykit-sdk/core@1.1.93
