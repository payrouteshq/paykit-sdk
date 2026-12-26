# @paykit-sdk/flutterwave

## 1.0.2

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 1.0.0

### Major Changes

- 783b61a: feat: added flutterwave provider with v3 and v4 api support
