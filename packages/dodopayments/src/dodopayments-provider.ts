import {
  AbstractPayKitProvider,
  capturePaymentSchema,
  CapturePaymentSchema,
  Checkout,
  createCheckoutSchema,
  CreateCheckoutSchema,
  CreateCustomerParams,
  createCustomerSchema,
  createPaymentSchema,
  CreatePaymentSchema,
  createRefundSchema,
  CreateRefundSchema,
  CreateSubscriptionSchema,
  Customer,
  hashWebhookPayload,
  Invoice,
  isEmailCustomer,
  isIdCustomer,
  omitInternalMetadata,
  OperationFailedError,
  parseCustomerName,
  paykitEvent$InboundSchema,
  PayKitProvider,
  PaykitProviderOptions,
  Payment,
  ProviderMetadataRegistry,
  ProviderNotSupportedError,
  Refund,
  ResourceNotFoundError,
  retrieveCheckoutSchema,
  retrieveCustomerSchema,
  retrievePaymentSchema,
  retrieveSubscriptionSchema,
  schema,
  Schema,
  stringifyMetadataValues,
  Subscription,
  UpdateCustomerParams,
  updateCustomerSchema,
  UpdatePaymentSchema,
  updateSubscriptionSchema,
  UpdateSubscriptionSchema,
  ValidationError,
  WebhookError,
  WebhookEventPayload,
  WebhookHandlerConfig,
} from '@paykit-sdk/core';
import DodoPayments from 'dodopayments';
import {
  Checkout$inboundSchema,
  Customer$inboundSchema,
  Invoice$inboundSchema,
  Payment$inboundSchema,
  Refund$inboundSchema,
  Subscription$inboundSchema,
} from './utils/mapper';

export interface DodoPaymentsMetadata
  extends ProviderMetadataRegistry {
  checkout: Partial<DodoPayments.CheckoutSessionCreateParams>;
  customer: Partial<DodoPayments.CustomerCreateParams>;
  payment: Partial<DodoPayments.CheckoutSessionCreateParams>;
  subscription: Partial<DodoPayments.SubscriptionUpdateParams>;
  refund: Partial<DodoPayments.RefundCreateParams>;
}

type DodoPaymentsWebhookPayload = ReturnType<
  DodoPayments['webhooks']['unwrap']
>;

export type DodoPaymentsRawEvents = {
  [Event in DodoPaymentsWebhookPayload as `dodopayments.${Event['type']}`]: Event;
};

export interface DodoPaymentsOptions extends PaykitProviderOptions {
  apiKey: string;
}

const dodoPaymentsOptionsSchema = schema<DodoPaymentsOptions>()(
  Schema.object({
    apiKey: Schema.string().min(1),
    isSandbox: Schema.boolean(),
    debug: Schema.boolean().optional(),
  }),
);

const providerName = 'dodopayments';

export class DodoPaymentsProvider
  extends AbstractPayKitProvider
  implements
    PayKitProvider<
      DodoPaymentsMetadata,
      DodoPayments,
      DodoPaymentsRawEvents
    >
{
  readonly providerName = providerName;

  private dodoPayments: DodoPayments;
  private readonly debug: boolean;

  readonly isSandbox: boolean;

  constructor(config: DodoPaymentsOptions) {
    super(dodoPaymentsOptionsSchema, config, providerName);
    this.isSandbox = config.isSandbox;
    this.debug = config.debug ?? config.isSandbox;
    this.dodoPayments = new DodoPayments({
      bearerToken: config.apiKey,
      environment: config.isSandbox ? 'test_mode' : 'live_mode',
    });
  }

  get _native() {
    return this.dodoPayments;
  }

  private applyCustomer(
    options: { customer?: DodoPayments.CustomerRequest | null },
    customer: unknown,
  ): void {
    if (isIdCustomer(customer)) {
      options.customer = { customer_id: String(customer.id) };
    } else if (isEmailCustomer(customer)) {
      options.customer = { email: customer.email };
    }
  }

  private isNotFoundError(error: unknown): boolean {
    if (error instanceof DodoPayments.NotFoundError) return true;
    return (
      typeof error === 'object' &&
      error !== null &&
      'status' in error &&
      (error as { status?: unknown }).status === 404
    );
  }

  /**
   * Checkout Management
   */
  createCheckout = async (
    params: CreateCheckoutSchema<DodoPaymentsMetadata['checkout']>,
  ): Promise<Checkout> => {
    const { error, data } = createCheckoutSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'createCheckout',
      );
    }

    const { metadata, item_id, quantity } = data;
    const providerMetadata = data.provider_metadata as
      | DodoPaymentsMetadata['checkout']
      | undefined;

    const checkoutMetadata = stringifyMetadataValues({
      ...(providerMetadata?.metadata ?? {}),
      ...(metadata ?? {}),
    });

    const checkoutCreateOptions: DodoPayments.CheckoutSessionCreateParams =
      {
        ...providerMetadata,
        product_cart: [{ product_id: item_id, quantity }],
        metadata: checkoutMetadata,
        return_url: data.success_url,
        cancel_url: data.cancel_url,
      };

    this.applyCustomer(checkoutCreateOptions, data.customer);

    if (data.billing) {
      checkoutCreateOptions.billing_address = {
        street: data.billing.address.line1,
        zipcode: data.billing.address.postal_code,
        city: data.billing.address.city,
        state: data.billing.address.state,
        country: data.billing.address
          .country as DodoPayments.CountryCode,
      };

      checkoutCreateOptions.metadata = {
        ...checkoutMetadata,
        _shipping_phone: data.billing.address.phone ?? '',
      };
    }

    const session = await this.dodoPayments.checkoutSessions.create(
      checkoutCreateOptions,
    );

    if (!session.checkout_url) {
      throw new OperationFailedError(
        'Dodo Payments did not return a hosted checkout URL',
        this.providerName,
      );
    }

    return Checkout$inboundSchema(session, data);
  };

  updateCheckout = async (): Promise<Checkout> => {
    throw new ProviderNotSupportedError(
      'updateCheckout',
      this.providerName,
      {
        reason: 'Dodo Payments does not support updating checkouts',
      },
    );
  };

  previewCheckout = async (
    params: DodoPayments.CheckoutSessionPreviewParams,
  ): Promise<{ amount: number; currency: string }> => {
    const preview =
      await this.dodoPayments.checkoutSessions.preview(params);

    return {
      amount: preview.current_breakup.total_amount,
      currency: preview.currency,
    };
  };

  retrieveCheckoutStatus = async (
    id: string,
  ): Promise<DodoPayments.CheckoutSessionStatus> => {
    const { error } = retrieveCheckoutSchema.safeParse({ id });

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'retrieveCheckoutStatus',
      );
    }

    return this.dodoPayments.checkoutSessions.retrieve(id);
  };

  retrieveCheckout = async (
    _id: string,
  ): Promise<Checkout | null> => {
    throw new ProviderNotSupportedError(
      'retrieveCheckout',
      this.providerName,
      {
        alternative:
          'Use retrieveCheckoutStatus to check payment status',
      },
    );
  };

  deleteCheckout = async (): Promise<null> => {
    throw new ProviderNotSupportedError(
      'deleteCheckout',
      this.providerName,
      {
        reason: 'Dodo Payments does not support deleting checkouts',
      },
    );
  };

  /**
   * Customer Management
   */
  createCustomer = async (
    params: CreateCustomerParams<DodoPaymentsMetadata['customer']>,
  ): Promise<Customer> => {
    const { error, data } = createCustomerSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'createCustomer',
      );
    }

    const { email, metadata } = data;
    const providerMetadata = data.provider_metadata as
      | DodoPaymentsMetadata['customer']
      | undefined;

    const { fullName: name } = parseCustomerName({
      name: data.name,
      email,
    });

    const mergedMetadata = stringifyMetadataValues({
      ...(providerMetadata?.metadata ?? {}),
      ...(metadata ?? {}),
    });

    const response = await this.dodoPayments.customers.create({
      ...providerMetadata,
      email,
      name,
      ...(data.phone !== undefined && { phone_number: data.phone }),
      ...(Object.keys(mergedMetadata).length > 0 && {
        metadata: mergedMetadata,
      }),
    });

    return Customer$inboundSchema(response);
  };

  updateCustomer = async (
    id: string,
    params: UpdateCustomerParams<
      Partial<DodoPayments.CustomerUpdateParams>
    >,
  ): Promise<Customer> => {
    const { error: idError } = retrieveCustomerSchema.safeParse({
      id,
    });

    if (idError) {
      throw ValidationError.fromZodError(
        idError,
        this.providerName,
        'updateCustomer',
      );
    }

    const { error, data } = updateCustomerSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'updateCustomer',
      );
    }

    const { email, name, metadata } = data;
    const providerMetadata = data.provider_metadata as
      | Partial<DodoPayments.CustomerUpdateParams>
      | undefined;

    const mergedMetadata =
      metadata != null || providerMetadata?.metadata != null
        ? stringifyMetadataValues({
            ...(providerMetadata?.metadata ?? {}),
            ...(metadata ?? {}),
          })
        : undefined;

    const response = await this.dodoPayments.customers.update(id, {
      ...providerMetadata,
      ...(email !== undefined && { email }),
      ...(name !== undefined && { name }),
      ...(mergedMetadata !== undefined && {
        metadata: mergedMetadata,
      }),
    });

    return Customer$inboundSchema(response);
  };

  retrieveCustomer = async (id: string): Promise<Customer | null> => {
    const { error } = retrieveCustomerSchema.safeParse({ id });

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'retrieveCustomer',
      );
    }

    try {
      const response =
        await this.dodoPayments.customers.retrieve(id);
      return Customer$inboundSchema(response);
    } catch (err) {
      if (this.isNotFoundError(err)) return null;
      throw err;
    }
  };

  deleteCustomer = async (_id: string): Promise<null> => {
    throw new ProviderNotSupportedError(
      'deleteCustomer',
      this.providerName,
      {
        reason: "Customers can't be deleted",
      },
    );
  };

  /**
   * Subscription Management
   */
  createSubscription = async (
    _params: CreateSubscriptionSchema<
      DodoPaymentsMetadata['subscription']
    >,
  ): Promise<Subscription> => {
    throw new ProviderNotSupportedError(
      'createSubscription',
      this.providerName,
      {
        reason:
          'Dodo Payments deprecated direct subscription creation; subscriptions are created via checkout sessions.',
        alternative:
          'Use createCheckout with a subscription product ID.',
      },
    );
  };

  updateSubscription = async (
    id: string,
    params: UpdateSubscriptionSchema<
      DodoPaymentsMetadata['subscription']
    >,
  ): Promise<Subscription> => {
    const { error: idError } = retrieveSubscriptionSchema.safeParse({
      id,
    });

    if (idError) {
      throw ValidationError.fromZodError(
        idError,
        this.providerName,
        'updateSubscription',
      );
    }

    const { error, data } =
      updateSubscriptionSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'updateSubscription',
      );
    }

    const providerMetadata = data.provider_metadata as
      | DodoPaymentsMetadata['subscription']
      | undefined;

    const mergedMetadata = stringifyMetadataValues({
      ...(providerMetadata?.metadata ?? {}),
      ...(data.metadata ?? {}),
    });

    const response = await this.dodoPayments.subscriptions.update(
      id,
      {
        ...providerMetadata,
        metadata: mergedMetadata,
      },
    );

    return Subscription$inboundSchema(response);
  };

  cancelSubscription = async (id: string): Promise<Subscription> => {
    const { error } = retrieveSubscriptionSchema.safeParse({ id });

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'cancelSubscription',
      );
    }

    const response = await this.dodoPayments.subscriptions.update(
      id,
      {
        status: 'cancelled',
      },
    );

    return Subscription$inboundSchema(response);
  };

  deleteSubscription = async (id: string): Promise<null> => {
    const { error } = retrieveSubscriptionSchema.safeParse({ id });

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'deleteSubscription',
      );
    }

    await this.cancelSubscription(id);
    return null;
  };

  retrieveSubscription = async (
    id: string,
  ): Promise<Subscription | null> => {
    const { error } = retrieveSubscriptionSchema.safeParse({ id });

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'retrieveSubscription',
      );
    }

    try {
      const response =
        await this.dodoPayments.subscriptions.retrieve(id);
      return Subscription$inboundSchema(response);
    } catch (err) {
      if (this.isNotFoundError(err)) return null;
      throw err;
    }
  };

  /**
   * Payment Management
   */
  createPayment = async (
    params: CreatePaymentSchema<DodoPaymentsMetadata['payment']>,
  ): Promise<Payment> => {
    const { error, data } = createPaymentSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'createPayment',
      );
    }

    const providerMetadata = data.provider_metadata as
      | DodoPaymentsMetadata['payment']
      | undefined;

    const productCart =
      providerMetadata?.product_cart ??
      (data.item_id
        ? [
            {
              product_id: data.item_id,
              quantity: 1,
              amount: data.amount,
            },
          ]
        : null);

    if (!productCart || productCart.length === 0) {
      throw new ValidationError(
        'Dodo Payments requires item_id (or provider_metadata.product_cart) to create a payment',
        {
          field: 'item_id',
          provider: this.providerName,
          method: 'createPayment',
        },
      );
    }

    const paymentMetadata = stringifyMetadataValues({
      ...(providerMetadata?.metadata ?? {}),
      ...(data.metadata ?? {}),
    });

    const checkoutOptions: DodoPayments.CheckoutSessionCreateParams =
      {
        ...providerMetadata,
        product_cart: productCart,
        metadata: paymentMetadata,
      };

    this.applyCustomer(checkoutOptions, data.customer);

    if (data.billing) {
      checkoutOptions.billing_address = {
        street: data.billing.address.line1,
        zipcode: data.billing.address.postal_code,
        city: data.billing.address.city,
        state: data.billing.address.state,
        country: data.billing.address
          .country as DodoPayments.CountryCode,
      };

      checkoutOptions.metadata = {
        ...paymentMetadata,
        _shipping_phone: data.billing.address.phone ?? '',
      };
    }

    const session =
      await this.dodoPayments.checkoutSessions.create(
        checkoutOptions,
      );

    return {
      id: session.session_id,
      amount: data.amount,
      currency: data.currency,
      customer: data.customer,
      status: 'pending',
      metadata: omitInternalMetadata(
        checkoutOptions.metadata ?? paymentMetadata,
      ),
      item_id: data.item_id ?? productCart[0]?.product_id ?? null,
      requires_action: true,
      payment_url: session.checkout_url ?? null,
    };
  };

  updatePayment = async (
    _id: string,
    _params: UpdatePaymentSchema<DodoPaymentsMetadata['payment']>,
  ): Promise<Payment> => {
    throw new ProviderNotSupportedError(
      'updatePayment',
      this.providerName,
      {
        reason: 'Dodo Payments does not support updating payments',
      },
    );
  };

  retrievePayment = async (id: string): Promise<Payment | null> => {
    const { error } = retrievePaymentSchema.safeParse({ id });

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'retrievePayment',
      );
    }

    try {
      const response = await this.dodoPayments.payments.retrieve(id);
      return Payment$inboundSchema(response);
    } catch (err) {
      if (this.isNotFoundError(err)) return null;
      throw err;
    }
  };

  deletePayment = async (_id: string): Promise<null> => {
    throw new ProviderNotSupportedError(
      'deletePayment',
      this.providerName,
      {
        reason: 'Dodo Payments does not support deleting payments',
      },
    );
  };

  capturePayment = async (
    id: string,
    params: CapturePaymentSchema,
  ): Promise<Payment> => {
    const { error } = capturePaymentSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'capturePayment',
      );
    }

    // Dodo Payments auto-captures payments; return the current payment state
    const payment = await this.retrievePayment(id);

    if (!payment) {
      throw new ResourceNotFoundError(
        'Payment',
        id,
        this.providerName,
      );
    }

    return payment;
  };

  cancelPayment = async (_id: string): Promise<Payment> => {
    throw new ProviderNotSupportedError(
      'cancelPayment',
      this.providerName,
      {
        reason: 'Dodo Payments does not support canceling payments',
      },
    );
  };

  /**
   * Refund Management
   */
  createRefund = async (
    params: CreateRefundSchema<DodoPaymentsMetadata['refund']>,
  ): Promise<Refund> => {
    const { error, data } = createRefundSchema.safeParse(params);

    if (error) {
      throw ValidationError.fromZodError(
        error,
        this.providerName,
        'createRefund',
      );
    }

    const providerMetadata = data.provider_metadata as
      | DodoPaymentsMetadata['refund']
      | undefined;

    const mergedMetadata = stringifyMetadataValues({
      ...(providerMetadata?.metadata ?? {}),
      ...(data.metadata ?? {}),
    });

    const refundParams: DodoPayments.RefundCreateParams = {
      ...providerMetadata,
      payment_id: data.payment_id,
      ...(data.reason != null && { reason: data.reason }),
      ...(Object.keys(mergedMetadata).length > 0 && {
        metadata: mergedMetadata,
      }),
    };

    if (!providerMetadata?.items && data.amount > 0) {
      const lineItems =
        await this.dodoPayments.payments.retrieveLineItems(
          data.payment_id,
        );

      if (lineItems.items.length === 1) {
        const onlyItem = lineItems.items[0];
        if (data.amount < onlyItem.refundable_amount) {
          refundParams.items = [
            {
              item_id: onlyItem.items_id,
              amount: data.amount,
            },
          ];
          refundParams.currency =
            providerMetadata?.currency ?? lineItems.currency;
        }
      } else if (lineItems.items.length > 1) {
        const totalRefundable = lineItems.items.reduce(
          (sum, item) => sum + item.refundable_amount,
          0,
        );
        if (data.amount !== totalRefundable) {
          throw new ValidationError(
            'Partial refunds for multi-item Dodo Payments orders require provider_metadata.items specifying each item_id and amount',
            {
              field: 'provider_metadata.items',
              provider: this.providerName,
              method: 'createRefund',
            },
          );
        }
      }
    }

    const refund =
      await this.dodoPayments.refunds.create(refundParams);

    return Refund$inboundSchema(refund);
  };

  /**
   * Webhook Handling
   */
  handleWebhook = async (
    params: WebhookHandlerConfig,
    webhookSecret: string | null,
  ): Promise<Array<WebhookEventPayload<DodoPaymentsRawEvents>>> => {
    if (!webhookSecret) {
      throw new WebhookError(
        'webhookSecret is required for Dodo Payments webhook verification',
        { provider: this.providerName },
      );
    }

    const { body, headersAsObject } = params;

    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(headersAsObject)) {
      headers[key.toLowerCase()] = value;
    }

    const event = this.dodoPayments.webhooks.unwrap(body, {
      headers,
      key: webhookSecret,
    });

    const webhookId =
      headers['webhook-id'] || hashWebhookPayload(event.type, body);

    const headerTimestamp = Number.parseInt(
      headers['webhook-timestamp'] ?? '',
      10,
    );
    const eventTimestamp = Math.floor(
      new Date(event.timestamp).getTime() / 1000,
    );
    const created = Number.isFinite(headerTimestamp)
      ? headerTimestamp
      : Number.isFinite(eventTimestamp)
        ? eventTimestamp
        : 0;

    const results: Array<
      WebhookEventPayload<DodoPaymentsRawEvents>
    > = [
      {
        id: webhookId,
        type: `dodopayments.${event.type}`,
        created,
        data: event as any,
        is_raw: true,
      },
    ];

    const processStandard = (): Array<
      WebhookEventPayload<DodoPaymentsRawEvents>
    > | null => {
      switch (event.type) {
        case 'payment.succeeded':
          return [
            paykitEvent$InboundSchema<Payment>({
              id: webhookId,
              type: 'payment.succeeded',
              created,
              data: Payment$inboundSchema(event.data),
            }),
          ];

        case 'payment.failed':
        case 'payment.cancelled':
          return [
            paykitEvent$InboundSchema<Payment>({
              id: webhookId,
              type: 'payment.failed',
              created,
              data: Payment$inboundSchema(event.data),
            }),
          ];

        case 'payment.processing':
          return [
            paykitEvent$InboundSchema<Payment>({
              id: webhookId,
              type: 'payment.updated',
              created,
              data: Payment$inboundSchema(event.data),
            }),
          ];

        case 'subscription.active':
          return [
            paykitEvent$InboundSchema<Subscription>({
              id: webhookId,
              type: 'subscription.created',
              created,
              data: Subscription$inboundSchema(event.data),
            }),
          ];

        case 'subscription.updated':
        case 'subscription.renewed':
        case 'subscription.plan_changed':
        case 'subscription.paused':
        case 'subscription.unpaused':
        case 'subscription.on_hold':
        case 'subscription.past_due':
        case 'subscription.failed':
        case 'subscription.expired':
        case 'subscription.update_payment_method':
          return [
            paykitEvent$InboundSchema<Subscription>({
              id: webhookId,
              type: 'subscription.updated',
              created,
              data: Subscription$inboundSchema(event.data),
            }),
          ];

        case 'subscription.cancelled':
          return [
            paykitEvent$InboundSchema<Subscription>({
              id: webhookId,
              type: 'subscription.canceled',
              created,
              data: Subscription$inboundSchema(event.data),
            }),
          ];

        case 'refund.succeeded':
        case 'refund.failed':
          return [
            paykitEvent$InboundSchema<Refund>({
              id: webhookId,
              type: 'refund.created',
              created,
              data: Refund$inboundSchema(event.data),
            }),
          ];

        case 'invoice.paid': {
          const billingMode =
            event.data.frequency.type === 'recurring' ||
            event.data.subscription_ids.length > 0
              ? 'recurring'
              : 'one_time';

          return [
            paykitEvent$InboundSchema<Invoice>({
              id: webhookId,
              type: 'invoice.generated',
              created,
              data: Invoice$inboundSchema({
                ...event.data,
                billingMode,
              }),
            }),
          ];
        }

        default:
          return null;
      }
    };

    const mapped = processStandard();
    if (mapped) {
      results.push(...mapped);
    } else if (this.debug) {
      console.info(
        `No standard mapping found for Dodo Payments event: ${event.type}. It is still available as a raw event.`,
      );
    }

    return results;
  };
}
