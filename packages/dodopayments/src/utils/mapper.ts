import {
  BillingMode,
  Checkout,
  CreateCheckoutSchema,
  Customer,
  Invoice,
  omitInternalMetadata,
  PaykitMetadata,
  Payment,
  PaymentStatus,
  Refund,
  Subscription,
  SubscriptionBillingInterval,
  SubscriptionStatus,
} from '@paykit-sdk/core';
import DodoPayments from 'dodopayments';

/**
 * @internal
 */
const PAYMENT_STATUS_MAP: Record<
  DodoPayments.IntentStatus,
  PaymentStatus
> = {
  succeeded: 'succeeded',
  failed: 'failed',
  cancelled: 'canceled',
  processing: 'processing',
  requires_capture: 'requires_capture',
  partially_captured: 'requires_capture',
  partially_captured_and_capturable: 'requires_capture',
  requires_payment_method: 'requires_action',
  requires_confirmation: 'requires_action',
  requires_customer_action: 'requires_action',
  requires_merchant_action: 'requires_action',
};

/**
 * @internal
 */
export const Checkout$inboundSchema = (
  session: DodoPayments.CheckoutSessionResponse,
  input: CreateCheckoutSchema,
): Checkout => {
  return {
    id: session.session_id,
    payment_url: session.checkout_url ?? '',
    customer: input.customer,
    session_type: input.session_type,
    products: [{ id: input.item_id, quantity: input.quantity }],
    metadata: input.metadata
      ? omitInternalMetadata(input.metadata)
      : null,
    currency: '',
    amount: 0,
    subscription: input.subscription,
  };
};

/**
 * @internal
 */
export const Customer$inboundSchema = (
  customer: DodoPayments.Customer,
): Customer => {
  return {
    id: customer.customer_id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone_number ?? null,
    metadata: omitInternalMetadata(customer.metadata ?? {}),
    created_at: new Date(customer.created_at),
    updated_at: null,
    custom_fields: {
      blocked_at: customer.blocked_at ?? null,
      blocklist_entry_id: customer.blocklist_entry_id ?? null,
      business_id: customer.business_id ?? null,
    },
  };
};

/**
 * @internal
 */
export const Subscription$inboundSchema = (
  subscription: DodoPayments.Subscription,
): Subscription => {
  const subscriptionStatusMap: Record<
    DodoPayments.Subscription['status'],
    SubscriptionStatus
  > = {
    active: 'active',
    cancelled: 'canceled',
    expired: 'expired',
    pending: 'pending',
    failed: 'pending',
    on_hold: 'pending',
    paused: 'pending',
    past_due: 'past_due',
  };

  const status = subscriptionStatusMap[subscription.status];

  return {
    id: subscription.subscription_id,
    customer: subscription.customer.customer_id
      ? { id: subscription.customer.customer_id }
      : subscription.customer.email
        ? { email: subscription.customer.email }
        : null,
    status,
    current_period_start: new Date(
      subscription.previous_billing_date,
    ),
    current_period_end: new Date(subscription.next_billing_date),
    metadata: omitInternalMetadata(subscription.metadata ?? {}),
    item_id: subscription.product_id,
    billing_interval:
      subscription.payment_frequency_interval.toLowerCase() as SubscriptionBillingInterval,
    currency: subscription.currency,
    amount: subscription.recurring_pre_tax_amount,
    requires_action: false,
    payment_url: null,
    custom_fields:
      subscription.custom_field_responses?.reduce<
        Record<string, unknown>
      >((fields, response) => {
        const fieldResponse = response as unknown as Record<
          string,
          unknown
        >;
        const fieldId =
          fieldResponse.field_id ??
          fieldResponse.field_name ??
          fieldResponse.name ??
          fieldResponse.key;
        if (typeof fieldId === 'string') {
          fields[fieldId] = response.value;
        }
        return fields;
      }, {}) ?? null,
  };
};

/**
 * @internal
 */
type InvoicePayload = DodoPayments.Invoice & {
  billingMode: BillingMode;
};

export const Invoice$inboundSchema = (
  invoice: InvoicePayload,
): Invoice => {
  const status = (() => {
    if (invoice.status === 'paid') return 'paid';
    return 'open';
  })();

  const rawMetadata =
    invoice.metadata &&
    typeof invoice.metadata === 'object' &&
    !Array.isArray(invoice.metadata)
      ? (invoice.metadata as Record<string, unknown>)
      : {};

  return {
    id: invoice.invoice_id,
    amount_paid: invoice.total_amount,
    currency: invoice.currency,
    metadata: omitInternalMetadata(rawMetadata),
    customer: invoice.customer.customer_id
      ? { id: invoice.customer.customer_id }
      : invoice.customer.email
        ? { email: invoice.customer.email }
        : null,
    billing_mode: invoice.billingMode,
    status,
    subscription_id: invoice.subscription_ids?.[0] ?? null,
    paid_at:
      status === 'paid'
        ? new Date(invoice.created_at).toISOString()
        : null,
    line_items: null,
    custom_fields: null,
  };
};

/**
 * @internal
 */
export const Payment$inboundSchema = (
  payment: DodoPayments.Payment,
): Payment => {
  return {
    id: payment.payment_id,
    amount: payment.total_amount,
    currency: payment.currency,
    customer: payment.customer.customer_id
      ? { id: payment.customer.customer_id }
      : payment.customer.email
        ? { email: payment.customer.email }
        : null,
    status:
      payment.status == null
        ? 'pending'
        : (PAYMENT_STATUS_MAP[payment.status] ?? 'pending'),
    metadata: omitInternalMetadata(
      (payment.metadata ?? {}) as PaykitMetadata,
    ),
    item_id: payment.product_cart?.[0]?.product_id ?? null,
    requires_action:
      payment.status === 'requires_payment_method' ||
      payment.status === 'requires_confirmation' ||
      payment.status === 'requires_customer_action' ||
      payment.status === 'requires_merchant_action',
    payment_url: payment.payment_link ?? null,
  };
};

/**
 * @internal
 */
export const Refund$inboundSchema = (
  refund: DodoPayments.Refund,
): Refund => {
  const statusMap: Record<
    DodoPayments.RefundStatus,
    NonNullable<Refund['status']>
  > = {
    succeeded: 'succeeded',
    failed: 'failed',
    pending: 'pending',
    review: 'pending',
  };

  return {
    id: refund.refund_id,
    amount: refund.amount ?? 0,
    currency: refund.currency ?? '',
    reason: refund.reason ?? null,
    status: statusMap[refund.status] ?? 'failed',
    metadata: omitInternalMetadata(refund.metadata ?? {}),
  };
};
