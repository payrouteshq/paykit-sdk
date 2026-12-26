# @paykit-sdk/paystack

## 1.3.6

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 1.3.5

### Patch Changes

- afd9941: fix: derive deterministic webhook event ids from payload content instead of random uuids so retries dedupe correctly

## 1.3.4

### Patch Changes

- a9f7b4a: chore: expose the http client on API providers

## 1.3.3

### Patch Changes

- 2f8ca01: fix(paystack): bypass \_toCamel when feeding API responses into provider mappers to fix undefined ids and timestamps
  fix(paystack): use refund currency from response instead of hardcoded NGN
  fix(paystack): throw on failed subscription disable

## 1.3.2

### Patch Changes

- b93ba18: chore: bump versions

## 1.3.1

### Patch Changes

- 71f9719: feat: added integrations for chapa payment provider and more improvements

## 1.3.0

### Minor Changes

- c9ea9eb: chore: bump provider versions and tighten core peer dependency range to ^1.2.3

## 1.0.1

### Patch Changes

- 1c727ff: fix: make webhooksecret and customer phone nullable, medusa adapter improvements and more
- Updated dependencies [1c727ff]
  - @paykit-sdk/core@1.1.103
