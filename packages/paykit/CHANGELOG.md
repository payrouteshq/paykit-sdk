# @paykit-sdk/core

## 1.4.1

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 1.4.0

### Minor Changes

- 0deb530: fix(bachs) expose refund status so refund.created can be told apart from paid and failed refunds

## 1.3.4

### Patch Changes

- afd9941: fix: derive deterministic webhook event ids from payload content instead of random uuids so retries dedupe correctly

## 1.3.3

### Patch Changes

- c55abd8: feat: added moneygram provider

## 1.3.2

### Patch Changes

- b93ba18: chore: bump versions

## 1.3.1

### Patch Changes

- 71f9719: feat: added integrations for chapa payment provider and more improvements

## 1.3.0

### Minor Changes

- c9ea9eb: chore: bump provider versions and tighten core peer dependency range to ^1.2.3

## 1.2.3

### Patch Changes

- 5c54886: fix(gopay): correctly spread contact values in API request

## 1.1.103

### Patch Changes

- 1c727ff: fix: make webhooksecret and customer phone nullable, medusa adapter improvements and more

## 1.1.102

### Patch Changes

- ee8c374: feat: improved gopay apis

## 1.1.101

### Patch Changes

- 97cf16c: chore: add error instance to validator function

## 1.1.100

### Patch Changes

- d0ab08a: chore: removed `@sindresorhus/is` from deps

## 1.1.99

### Patch Changes

- 6ed7b03: chore: removed chalk from core deps

## 1.1.98

### Patch Changes

- 66e4462: chore: stabilized polar provider

## 1.1.97

### Patch Changes

- c9d4656: chore: sixth attempt of testing automated publishing

## 1.1.96

### Patch Changes

- a470047: chore: fifth attempt of testing automated publishing

## 1.1.95

### Patch Changes

- 13c1a4d: chore: fourth attempt of testing automated publishing

## 1.1.94

### Patch Changes

- 084f946: chore: third attempt of testing automated publishing

## 1.1.93

### Patch Changes

- 3637d2d: feat: added changeset
