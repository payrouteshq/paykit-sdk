# @paykit-sdk/moneygram

## 0.1.3

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 0.1.2

### Patch Changes

- a9f7b4a: chore: expose the http client on API providers

## 0.1.1

### Patch Changes

- c55abd8: feat: added moneygram provider
