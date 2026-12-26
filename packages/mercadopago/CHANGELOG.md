# @paykit-sdk/mercadopago

## 1.0.4

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 1.0.3

### Patch Changes

- afd9941: fix: derive deterministic webhook event ids from payload content instead of random uuids so retries dedupe correctly

## 1.0.2

### Patch Changes

- a9f7b4a: chore: expose the http client on API providers

## 1.0.1

### Patch Changes

- b93ba18: chore: bump versions

## 1.0.0

### Major Changes

- 3b1b567: feat: added mercadopago and xendit providers
