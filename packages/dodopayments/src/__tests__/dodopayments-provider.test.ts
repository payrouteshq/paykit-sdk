import {
  ConfigurationError,
  OperationFailedError,
  ProviderNotSupportedError,
  ResourceNotFoundError,
  ValidationError,
  WebhookError,
} from '@paykit-sdk/core';
import DodoPayments from 'dodopayments';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DodoPaymentsProvider } from '../dodopayments-provider';
import {
  Customer$inboundSchema,
  Invoice$inboundSchema,
  Payment$inboundSchema,
  Refund$inboundSchema,
  Subscription$inboundSchema,
} from '../utils/mapper';

const makeProvider = () =>
  new DodoPaymentsProvider({
    apiKey: 'dodo_test_key',
    isSandbox: true,
    debug: false,
  });

const makeNativeMock = (provider: DodoPaymentsProvider) => {
  const native = {
    checkoutSessions: {
      create: vi.fn(),
      preview: vi.fn(),
      retrieve: vi.fn(),
    },
    customers: {
      create: vi.fn(),
      update: vi.fn(),
      retrieve: vi.fn(),
    },
    subscriptions: {
      retrieve: vi.fn(),
      update: vi.fn(),
    },
    payments: {
      retrieve: vi.fn(),
      retrieveLineItems: vi.fn(),
    },
    refunds: {
      create: vi.fn(),
    },
    webhooks: {
      unwrap: vi.fn(),
    },
  };

  (provider as unknown as Record<string, unknown>).dodoPayments =
    native;

  return native;
};

const makeCustomerFixture = (
  overrides: Partial<DodoPayments.Customer> = {},
): DodoPayments.Customer => ({
  business_id: 'biz_1',
  created_at: '2026-01-01T00:00:00Z',
  customer_id: 'cus_1',
  email: 'buyer@example.com',
  name: 'Jane Doe',
  phone_number: '+15551234567',
  metadata: { tier: 'pro', __paykit: 'hidden' },
  blocked_at: null,
  blocklist_entry_id: null,
  ...overrides,
});

const makeSubscriptionFixture = (
  overrides: Partial<DodoPayments.Subscription> = {},
): DodoPayments.Subscription => ({
  addons: [],
  billing: { country: 'US' },
  billing_mode: 'normal',
  brand_id: 'brd_1',
  cancel_at_next_billing_date: false,
  created_at: '2026-01-01T00:00:00Z',
  credit_entitlement_cart: [],
  currency: 'USD',
  customer: {
    customer_id: 'cus_1',
    email: 'buyer@example.com',
    name: 'Jane Doe',
  },
  has_payment_method: true,
  metadata: { plan: 'pro', __paykit: 'internal' },
  meter_credit_entitlement_cart: [],
  meters: [],
  next_billing_date: '2026-02-01T00:00:00Z',
  on_demand: false,
  payment_frequency_count: 1,
  payment_frequency_interval: 'Month',
  previous_billing_date: '2026-01-01T00:00:00Z',
  product_id: 'pdt_1',
  quantity: 1,
  recurring_pre_tax_amount: 1999,
  status: 'active',
  subscription_id: 'sub_1',
  subscription_period_count: 1,
  subscription_period_interval: 'Month',
  tax_inclusive: false,
  trial_period_days: 0,
  trial_amount: null,
  ...overrides,
});

const makePaymentFixture = (
  overrides: Partial<DodoPayments.Payment> = {},
): DodoPayments.Payment => ({
  billing: { country: 'US' },
  brand_id: 'brd_1',
  business_id: 'biz_1',
  created_at: '2026-01-01T00:00:00Z',
  currency: 'USD',
  customer: {
    customer_id: 'cus_1',
    email: 'buyer@example.com',
    name: 'Jane Doe',
  },
  digital_products_delivered: false,
  disputes: [],
  includes_usage: false,
  is_multi_subscription: false,
  is_update_payment_method: false,
  metadata: { order: '123', __paykit: 'internal' },
  payment_id: 'pay_1',
  payment_provider: 'dodo',
  product_cart: [{ product_id: 'pdt_1', quantity: 1 }],
  refunds: [],
  retry_attempt: 0,
  service_periods: [],
  settlement_amount: 2500,
  settlement_currency: 'USD',
  status: 'succeeded',
  subscription_ids: [],
  total_amount: 2500,
  payment_link: 'https://checkout.dodopayments.com/pay_1',
  ...overrides,
});

const makeRefundFixture = (
  overrides: Partial<DodoPayments.Refund> = {},
): DodoPayments.Refund => ({
  brand_id: 'brd_1',
  business_id: 'biz_1',
  created_at: '2026-01-01T00:00:00Z',
  customer: {
    customer_id: 'cus_1',
    email: 'buyer@example.com',
    name: 'Jane Doe',
  },
  is_partial: false,
  metadata: { note: 'ok', __paykit: 'internal' },
  payment_id: 'pay_1',
  refund_id: 'ref_1',
  status: 'succeeded',
  amount: 2500,
  currency: 'USD',
  reason: 'customer_request',
  ...overrides,
});

const makeInvoiceFixture = (
  overrides: Partial<DodoPayments.Invoice> = {},
): DodoPayments.Invoice => ({
  allowed_actions: [],
  amount_due: 0,
  amount_paid: 1999,
  amount_refunded: 0,
  billing_mode: 'invoice_led',
  business_id: 'biz_1',
  created_at: '2026-01-01T00:00:00Z',
  credits: 0,
  currency: 'USD',
  customer: {
    billing_address: { country: 'US' },
    cc_emails: [],
    customer_id: 'cus_1',
    email: 'buyer@example.com',
  },
  discount_ids: [],
  editable_fields: [],
  frequency: { type: 'recurring', count: 1, interval: 'Month' },
  invoice_id: 'inv_1',
  metadata: { ref: 'r1' },
  refund_ids: [],
  retry_count: 0,
  review_required: false,
  row_version: 1,
  status: 'paid',
  subscription_ids: ['sub_1'],
  tags: [],
  tax: 0,
  total_amount: 1999,
  ...overrides,
});

const notFoundError = () =>
  Object.assign(new Error('Not found'), { status: 404 });

const webhookDto = (
  body = '{}',
  headers: Record<string, string> = {},
) => ({
  body,
  headersAsObject: {
    'webhook-id': 'wh_1',
    'webhook-timestamp': '1700000000',
    'webhook-signature': 'v1,sig',
    ...headers,
  },
  fullUrl: 'https://app.example.com/api/webhook',
});

describe('DodoPaymentsProvider constructor', () => {
  it('throws ConfigurationError when apiKey is missing', () => {
    expect(
      () => new DodoPaymentsProvider({ isSandbox: true } as never),
    ).toThrow(ConfigurationError);
  });

  it('exposes providerName, isSandbox, and native client', () => {
    const provider = makeProvider();
    expect(provider.providerName).toBe('dodopayments');
    expect(provider.isSandbox).toBe(true);
    expect(provider._native).toBeInstanceOf(DodoPayments);
  });
});

describe('DodoPaymentsProvider checkouts', () => {
  it('maps id-based customer, cancel_url, billing address, and merges metadata', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.checkoutSessions.create.mockResolvedValue({
      session_id: 'cks_1',
      checkout_url: 'https://checkout.dodopayments.com/cks_1',
    });

    const checkout = await provider.createCheckout({
      customer: { id: 'cus_1' },
      item_id: 'pdt_1',
      quantity: 2,
      session_type: 'one_time',
      success_url: 'https://example.com/success',
      cancel_url: 'https://example.com/cancel',
      metadata: { order_id: 'o1' },
      provider_metadata: { metadata: { source: 'web' } },
      billing: {
        currency: 'USD',
        address: {
          name: 'Jane Doe',
          line1: '123 Main St',
          city: 'NYC',
          state: 'NY',
          postal_code: '10001',
          country: 'US',
          phone: '+15551234567',
        },
      },
    });

    const [options] = native.checkoutSessions.create.mock.calls[0];
    expect(options.customer).toEqual({ customer_id: 'cus_1' });
    expect(options.return_url).toBe('https://example.com/success');
    expect(options.cancel_url).toBe('https://example.com/cancel');
    expect(options.billing_address).toEqual({
      street: '123 Main St',
      zipcode: '10001',
      city: 'NYC',
      state: 'NY',
      country: 'US',
    });
    expect(options.metadata).toEqual({
      source: 'web',
      order_id: 'o1',
      _shipping_phone: '+15551234567',
    });
    expect(checkout.id).toBe('cks_1');
    expect(checkout.payment_url).toBe(
      'https://checkout.dodopayments.com/cks_1',
    );
  });

  it('maps email-based customer', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.checkoutSessions.create.mockResolvedValue({
      session_id: 'cks_2',
      checkout_url: 'https://checkout.dodopayments.com/cks_2',
    });

    await provider.createCheckout({
      customer: { email: 'buyer@example.com' },
      item_id: 'pdt_1',
      quantity: 1,
      session_type: 'one_time',
      success_url: 'https://example.com/success',
      cancel_url: 'https://example.com/cancel',
      metadata: null,
    });

    const [options] = native.checkoutSessions.create.mock.calls[0];
    expect(options.customer).toEqual({ email: 'buyer@example.com' });
  });

  it('throws OperationFailedError when checkout_url is missing', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.checkoutSessions.create.mockResolvedValue({
      session_id: 'cks_3',
      checkout_url: null,
    });

    await expect(
      provider.createCheckout({
        customer: { email: 'buyer@example.com' },
        item_id: 'pdt_1',
        quantity: 1,
        session_type: 'one_time',
        success_url: 'https://example.com/success',
        cancel_url: 'https://example.com/cancel',
        metadata: null,
      }),
    ).rejects.toThrow(OperationFailedError);
  });

  it('supports previewCheckout and retrieveCheckoutStatus helpers', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.checkoutSessions.preview.mockResolvedValue({
      current_breakup: { total_amount: 2500 },
      currency: 'USD',
    });
    native.checkoutSessions.retrieve.mockResolvedValue({
      id: 'cks_1',
      created_at: '2026-01-01T00:00:00Z',
      payment_status: 'succeeded',
    });

    expect(
      await provider.previewCheckout({
        product_cart: [{ product_id: 'pdt_1', quantity: 1 }],
      }),
    ).toEqual({ amount: 2500, currency: 'USD' });

    expect(await provider.retrieveCheckoutStatus('cks_1')).toEqual({
      id: 'cks_1',
      created_at: '2026-01-01T00:00:00Z',
      payment_status: 'succeeded',
    });
  });

  it('throws ProviderNotSupportedError for unsupported checkout operations', async () => {
    const provider = makeProvider();
    await expect(provider.retrieveCheckout('cks_1')).rejects.toThrow(
      ProviderNotSupportedError,
    );
    await expect(provider.updateCheckout()).rejects.toThrow(
      ProviderNotSupportedError,
    );
    await expect(provider.deleteCheckout()).rejects.toThrow(
      ProviderNotSupportedError,
    );
  });
});

describe('DodoPaymentsProvider customers', () => {
  it('createCustomer sends phone_number and returns mapped customer', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.customers.create.mockResolvedValue(makeCustomerFixture());

    const customer = await provider.createCustomer({
      email: 'buyer@example.com',
      name: 'Jane Doe',
      phone: '+15551234567',
      billing: null,
      metadata: { tier: 'pro' },
    });

    expect(native.customers.create).toHaveBeenCalledWith({
      email: 'buyer@example.com',
      name: 'Jane Doe',
      phone_number: '+15551234567',
      metadata: { tier: 'pro' },
    });
    expect(customer.phone).toBe('+15551234567');
    expect(customer.metadata).toEqual({ tier: 'pro' });
  });

  it('updateCustomer sends updated fields', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.customers.update.mockResolvedValue(
      makeCustomerFixture({ name: 'Jane Smith' }),
    );

    const customer = await provider.updateCustomer('cus_1', {
      name: 'Jane Smith',
      metadata: { tier: 'enterprise' },
    });

    expect(native.customers.update).toHaveBeenCalledWith('cus_1', {
      name: 'Jane Smith',
      metadata: { tier: 'enterprise' },
    });
    expect(customer.name).toBe('Jane Smith');
  });

  it('retrieveCustomer returns mapped customer or null on 404', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.customers.retrieve.mockResolvedValueOnce(
      makeCustomerFixture(),
    );
    native.customers.retrieve.mockRejectedValueOnce(notFoundError());

    expect((await provider.retrieveCustomer('cus_1'))?.id).toBe(
      'cus_1',
    );
    expect(await provider.retrieveCustomer('cus_missing')).toBeNull();
  });

  it('deleteCustomer throws ProviderNotSupportedError', async () => {
    await expect(
      makeProvider().deleteCustomer('cus_1'),
    ).rejects.toThrow(ProviderNotSupportedError);
  });
});

describe('DodoPaymentsProvider subscriptions', () => {
  it('createSubscription throws ProviderNotSupportedError', async () => {
    await expect(
      makeProvider().createSubscription({} as never),
    ).rejects.toThrow(ProviderNotSupportedError);
  });

  it('updateSubscription merges metadata and returns mapped subscription', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.subscriptions.update.mockResolvedValue(
      makeSubscriptionFixture(),
    );

    const sub = await provider.updateSubscription('sub_1', {
      metadata: { org: 'acme' },
      provider_metadata: { metadata: { src: 'api' } },
    });

    expect(native.subscriptions.update).toHaveBeenCalledWith('sub_1', {
      metadata: { src: 'api', org: 'acme' },
    });
    expect(sub.id).toBe('sub_1');
    expect(sub.customer).toEqual({ id: 'cus_1' });
    expect(sub.billing_interval).toBe('month');
    expect(sub.amount).toBe(1999);
  });

  it('cancelSubscription and deleteSubscription cancel via status update', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.subscriptions.update.mockResolvedValue(
      makeSubscriptionFixture({ status: 'cancelled' }),
    );

    const canceled = await provider.cancelSubscription('sub_1');
    expect(native.subscriptions.update).toHaveBeenCalledWith('sub_1', {
      status: 'cancelled',
    });
    expect(canceled.status).toBe('canceled');

    expect(await provider.deleteSubscription('sub_1')).toBeNull();
  });

  it('retrieveSubscription returns mapped subscription or null on 404', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.subscriptions.retrieve.mockResolvedValueOnce(
      makeSubscriptionFixture(),
    );
    native.subscriptions.retrieve.mockRejectedValueOnce(
      notFoundError(),
    );

    expect((await provider.retrieveSubscription('sub_1'))?.id).toBe(
      'sub_1',
    );
    expect(
      await provider.retrieveSubscription('sub_missing'),
    ).toBeNull();
  });
});

describe('DodoPaymentsProvider payments', () => {
  it('createPayment creates a checkout session for item_id', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.checkoutSessions.create.mockResolvedValue({
      session_id: 'cks_pay_1',
      checkout_url: 'https://checkout.dodopayments.com/cks_pay_1',
    });

    const payment = await provider.createPayment({
      amount: 5000,
      currency: 'USD',
      customer: { id: 'cus_1' },
      item_id: 'pdt_1',
      capture_method: 'automatic',
      metadata: { order_id: 'ord_1' },
    });

    expect(native.checkoutSessions.create).toHaveBeenCalledWith({
      product_cart: [
        { product_id: 'pdt_1', quantity: 1, amount: 5000 },
      ],
      customer: { customer_id: 'cus_1' },
      metadata: { order_id: 'ord_1' },
    });
    expect(payment).toMatchObject({
      id: 'cks_pay_1',
      amount: 5000,
      currency: 'USD',
      status: 'pending',
      item_id: 'pdt_1',
      requires_action: true,
      payment_url: 'https://checkout.dodopayments.com/cks_pay_1',
    });
  });

  it('createPayment throws ValidationError when neither item_id nor product_cart is provided', async () => {
    const provider = makeProvider();
    await expect(
      provider.createPayment({
        amount: 5000,
        currency: 'USD',
        customer: { email: 'buyer@example.com' },
        item_id: null,
        capture_method: 'automatic',
      }),
    ).rejects.toThrow(ValidationError);
  });

  it('retrievePayment returns mapped payment or null on 404', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.payments.retrieve.mockResolvedValueOnce(
      makePaymentFixture(),
    );
    native.payments.retrieve.mockRejectedValueOnce(notFoundError());

    expect((await provider.retrievePayment('pay_1'))?.status).toBe(
      'succeeded',
    );
    expect(await provider.retrievePayment('pay_missing')).toBeNull();
  });

  it('capturePayment returns current state or throws ResourceNotFoundError', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.payments.retrieve.mockResolvedValueOnce(
      makePaymentFixture(),
    );
    native.payments.retrieve.mockRejectedValueOnce(notFoundError());

    expect(
      (await provider.capturePayment('pay_1', { amount: 2500 })).id,
    ).toBe('pay_1');
    await expect(
      provider.capturePayment('pay_missing', { amount: 2500 }),
    ).rejects.toThrow(ResourceNotFoundError);
  });

  it('throws ProviderNotSupportedError for updatePayment, deletePayment, cancelPayment', async () => {
    const provider = makeProvider();
    await expect(
      provider.updatePayment('pay_1', {}),
    ).rejects.toThrow(ProviderNotSupportedError);
    await expect(provider.deletePayment('pay_1')).rejects.toThrow(
      ProviderNotSupportedError,
    );
    await expect(provider.cancelPayment('pay_1')).rejects.toThrow(
      ProviderNotSupportedError,
    );
  });
});

describe('DodoPaymentsProvider refunds', () => {
  it('issues a full refund when amount is 0', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.refunds.create.mockResolvedValue(makeRefundFixture());

    const refund = await provider.createRefund({
      payment_id: 'pay_1',
      amount: 0,
      reason: 'requested_by_customer',
      metadata: { ticket: 't1' },
    });

    expect(native.payments.retrieveLineItems).not.toHaveBeenCalled();
    expect(native.refunds.create).toHaveBeenCalledWith({
      payment_id: 'pay_1',
      reason: 'requested_by_customer',
      metadata: { ticket: 't1' },
    });
    expect(refund.id).toBe('ref_1');
    expect(refund.status).toBe('succeeded');
  });

  it('maps single-item partial refunds via retrieveLineItems', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.payments.retrieveLineItems.mockResolvedValue({
      currency: 'USD',
      partial_refund_allowed: true,
      items: [
        {
          items_id: 'pdt_1',
          amount: 2500,
          refundable_amount: 2500,
          tax: 0,
        },
      ],
    });
    native.refunds.create.mockResolvedValue(
      makeRefundFixture({ amount: 1000, is_partial: true }),
    );

    const refund = await provider.createRefund({
      payment_id: 'pay_1',
      amount: 1000,
      reason: 'partial',
      metadata: null,
    });

    expect(native.refunds.create).toHaveBeenCalledWith({
      payment_id: 'pay_1',
      reason: 'partial',
      items: [{ item_id: 'pdt_1', amount: 1000 }],
      currency: 'USD',
    });
    expect(refund.amount).toBe(1000);
  });

  it('throws ValidationError for partial refund on multi-item order without provider_metadata.items', async () => {
    const provider = makeProvider();
    const native = makeNativeMock(provider);
    native.payments.retrieveLineItems.mockResolvedValue({
      currency: 'USD',
      partial_refund_allowed: true,
      items: [
        {
          items_id: 'pdt_1',
          amount: 1000,
          refundable_amount: 1000,
          tax: 0,
        },
        {
          items_id: 'pdt_2',
          amount: 1500,
          refundable_amount: 1500,
          tax: 0,
        },
      ],
    });

    await expect(
      provider.createRefund({
        payment_id: 'pay_1',
        amount: 500,
        reason: null,
        metadata: null,
      }),
    ).rejects.toThrow(ValidationError);
  });
});

describe('DodoPaymentsProvider handleWebhook', () => {
  const provider = makeProvider();
  let native: ReturnType<typeof makeNativeMock>;

  beforeEach(() => {
    native = makeNativeMock(provider);
  });

  it('rejects when webhookSecret is missing', async () => {
    await expect(
      provider.handleWebhook(webhookDto(), null),
    ).rejects.toThrow(WebhookError);
    expect(native.webhooks.unwrap).not.toHaveBeenCalled();
  });

  it('normalizes headers and propagates verification failures', async () => {
    native.webhooks.unwrap.mockImplementation(() => {
      throw new Error('invalid signature');
    });

    await expect(
      provider.handleWebhook(
        webhookDto('{}', { 'Webhook-Signature': 'bad' }),
        'whsec_test',
      ),
    ).rejects.toThrow('invalid signature');

    expect(native.webhooks.unwrap).toHaveBeenCalledWith('{}', {
      headers: expect.objectContaining({
        'webhook-signature': 'bad',
      }),
      key: 'whsec_test',
    });
  });

  it('maps payment.succeeded to raw + payment.succeeded', async () => {
    native.webhooks.unwrap.mockReturnValue({
      type: 'payment.succeeded',
      business_id: 'biz_1',
      timestamp: '2026-01-01T00:00:00Z',
      data: makePaymentFixture(),
    });

    const events = await provider.handleWebhook(
      webhookDto(),
      'whsec_test',
    );
    expect(events.map(e => e.type)).toEqual([
      'dodopayments.payment.succeeded',
      'payment.succeeded',
    ]);
    expect(events[0].is_raw).toBe(true);
    expect(events[1].data).toMatchObject({
      id: 'pay_1',
      status: 'succeeded',
      amount: 2500,
    });
  });

  it('maps subscription.cancelled to raw + subscription.canceled', async () => {
    native.webhooks.unwrap.mockReturnValue({
      type: 'subscription.cancelled',
      business_id: 'biz_1',
      timestamp: '2026-01-01T00:00:00Z',
      data: makeSubscriptionFixture({ status: 'cancelled' }),
    });

    const events = await provider.handleWebhook(
      webhookDto(),
      'whsec_test',
    );
    expect(events.map(e => e.type)).toEqual([
      'dodopayments.subscription.cancelled',
      'subscription.canceled',
    ]);
  });

  it('maps refund.succeeded to raw + refund.created', async () => {
    native.webhooks.unwrap.mockReturnValue({
      type: 'refund.succeeded',
      business_id: 'biz_1',
      timestamp: '2026-01-01T00:00:00Z',
      data: makeRefundFixture(),
    });

    const events = await provider.handleWebhook(
      webhookDto(),
      'whsec_test',
    );
    expect(events.map(e => e.type)).toEqual([
      'dodopayments.refund.succeeded',
      'refund.created',
    ]);
  });

  it('maps invoice.paid to raw + invoice.generated with recurring billing_mode', async () => {
    native.webhooks.unwrap.mockReturnValue({
      type: 'invoice.paid',
      business_id: 'biz_1',
      timestamp: '2026-01-01T00:00:00Z',
      data: makeInvoiceFixture(),
    });

    const events = await provider.handleWebhook(
      webhookDto(),
      'whsec_test',
    );
    expect(events.map(e => e.type)).toEqual([
      'dodopayments.invoice.paid',
      'invoice.generated',
    ]);
    expect(events[1].data).toMatchObject({
      id: 'inv_1',
      billing_mode: 'recurring',
      status: 'paid',
    });
  });
});

describe('dodopayments mappers', () => {
  it('omits internal metadata on Customer, Payment, Subscription, Refund', () => {
    expect(Customer$inboundSchema(makeCustomerFixture()).metadata).toEqual({
      tier: 'pro',
    });
    expect(Payment$inboundSchema(makePaymentFixture()).metadata).toEqual({
      order: '123',
    });
    expect(
      Subscription$inboundSchema(makeSubscriptionFixture()).metadata,
    ).toEqual({ plan: 'pro' });
    expect(Refund$inboundSchema(makeRefundFixture()).metadata).toEqual({
      note: 'ok',
    });
  });

  it('maps Refund pending and review statuses to pending', () => {
    expect(
      Refund$inboundSchema(makeRefundFixture({ status: 'pending' }))
        .status,
    ).toBe('pending');
    expect(
      Refund$inboundSchema(makeRefundFixture({ status: 'review' }))
        .status,
    ).toBe('pending');
    expect(
      Refund$inboundSchema(makeRefundFixture({ status: 'failed' }))
        .status,
    ).toBe('failed');
  });

  it('sets Invoice paid_at to null when status is not paid', () => {
    const inv = Invoice$inboundSchema({
      ...makeInvoiceFixture({ status: 'open', metadata: null }),
      billingMode: 'one_time',
    });
    expect(inv.status).toBe('open');
    expect(inv.paid_at).toBeNull();
    expect(inv.metadata).toEqual({});
  });
});
