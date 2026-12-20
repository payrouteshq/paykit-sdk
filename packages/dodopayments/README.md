# @paykit-sdk/dodopayments

Dodo Payments provider for PayKit.

## Installation

```bash
pnpm add @paykit-sdk/core @paykit-sdk/dodopayments dodopayments
```

## Usage

### Explicit configuration

```ts
import { PayKit } from '@paykit-sdk/core';
import { createDodoPayments } from '@paykit-sdk/dodopayments';

const paykit = new PayKit(
  createDodoPayments({
    apiKey: process.env.DODO_PAYMENTS_API_KEY!,
    isSandbox: process.env.NODE_ENV !== 'production',
  }),
);
```

### Environment variable helper

Set `DODO_PAYMENTS_API_KEY` (and optionally `DODO_PAYMENTS_ENVIRONMENT` to `test_mode` or `live_mode`):

```ts
import { PayKit } from '@paykit-sdk/core';
import { dodopayments } from '@paykit-sdk/dodopayments';

const paykit = new PayKit(dodopayments());
```

## Webhooks

Verify and handle Dodo Payments webhooks using your webhook secret:

```ts
const webhook = paykit.webhooks.setup({
  webhookSecret: process.env.DODO_PAYMENTS_WEBHOOK_KEY!,
});

webhook.on('payment.succeeded', async event => {
  console.log(event.data.id);
});

webhook.on('dodopayments.subscription.renewed', async payload => {
  console.log(payload.data.subscription_id);
});
```

## Provider Support Notes

- **Checkouts**: `createCheckout` is supported. `previewCheckout` and `retrieveCheckoutStatus` are exposed as provider helpers. `retrieveCheckout`, `updateCheckout`, and `deleteCheckout` throw `ProviderNotSupportedError`.
- **Customers**: `createCustomer`, `updateCustomer`, and `retrieveCustomer` (returns `null` on 404) are supported. `deleteCustomer` throws `ProviderNotSupportedError`.
- **Subscriptions**: `retrieveSubscription` (returns `null` on 404), `updateSubscription`, `cancelSubscription`, and `deleteSubscription` (cancels via status update) are supported. `createSubscription` throws `ProviderNotSupportedError` because direct subscription creation is deprecated in favor of checkout sessions.
- **Payments**: `createPayment` (via checkout session; requires `item_id` or `provider_metadata.product_cart`), `retrievePayment` (returns `null` on 404), and `capturePayment` (returns current payment state for auto-captured payments) are supported. `updatePayment`, `deletePayment`, and `cancelPayment` throw `ProviderNotSupportedError`.
- **Refunds**: `createRefund` is supported. For partial refunds on multi-item orders, pass `provider_metadata.items`.
