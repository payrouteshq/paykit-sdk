import {
  PaykitProviderOptions,
  ProviderMetadataRegistry,
  schema,
  Schema,
} from '@paykit-sdk/core';
import DodoPayments from 'dodopayments';

interface DodoPaymentsMetadata extends ProviderMetadataRegistry {}

type DodoPaymentsWebhookPayload = DodoPayments.WebhookPayload;

type DodoPayments = {
  [E in DodoPaymentsWebhookPayload as `DodoPayments.${E['type']}`]: E;
};
