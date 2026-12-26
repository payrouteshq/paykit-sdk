# @paykit-sdk/bachs

## 2.0.7

### Patch Changes

- 451ae6a: Type hint improvements:
  - `validateRequiredKeys` accepts `process.env` without casts
  - removed redundant `any` casts on webhook event data
  - `ValidationError.fromZodError` takes an `Error` instead of `any`
  - webhook handler types return `Promise<unknown>` instead of `Promise<any>`

## 2.0.6

### Patch Changes

- 0deb530: fix(bachs) expose refund status so refund.created can be told apart from paid and failed refunds

## 2.0.5

### Patch Changes

- 4f725c7: fix(bachs) create payment intent

## 2.0.4

### Patch Changes

- afd9941: fix: derive deterministic webhook event ids from payload content instead of random uuids so retries dedupe correctly

## 2.0.3

### Patch Changes

- cc63c7e: chore(bachs): impelment updated api spec

## 2.0.2

### Patch Changes

- 30121fd: chore: sync bachs openapi spec and complete the raw event types

## 2.0.1

### Patch Changes

- a9f7b4a: chore: expose the http client on API providers

## 2.0.0

### Major Changes

- b2cd78e: feat: added bachs provider
