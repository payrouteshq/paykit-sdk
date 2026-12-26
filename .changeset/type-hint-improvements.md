---
"@paykit-sdk/core": patch
"@paykit-sdk/bachs": patch
"@paykit-sdk/chapa": patch
"@paykit-sdk/comgate": patch
"@paykit-sdk/flutterwave": patch
"@paykit-sdk/gopay": patch
"@paykit-sdk/mercadopago": patch
"@paykit-sdk/moneygram": patch
"@paykit-sdk/monnify": patch
"@paykit-sdk/paypal": patch
"@paykit-sdk/paystack": patch
"@paykit-sdk/polar": patch
"@paykit-sdk/razorpay": patch
"@paykit-sdk/redsys": patch
"@paykit-sdk/remita": patch
"@paykit-sdk/stripe": patch
"@paykit-sdk/xendit": patch
---

Type hint improvements:

- `validateRequiredKeys` accepts `process.env` without casts
- removed redundant `any` casts on webhook event data
- `ValidationError.fromZodError` takes an `Error` instead of `any`
- webhook handler types return `Promise<unknown>` instead of `Promise<any>`
