import { validateRequiredKeys } from '@paykit-sdk/core';
import {
  DodoPaymentsOptions,
  DodoPaymentsProvider,
} from './dodopayments-provider';

export const createDodoPayments = (config: DodoPaymentsOptions) => {
  return new DodoPaymentsProvider(config);
};

export const dodopayments = () => {
  const envVars = validateRequiredKeys(
    ['DODO_PAYMENTS_API_KEY'],
    (process.env as Record<string, string>) ?? {},
    'Missing required environment variables: {keys}',
  );

  const isSandbox = process.env.DODO_PAYMENTS_ENVIRONMENT
    ? process.env.DODO_PAYMENTS_ENVIRONMENT === 'test_mode'
    : process.env.NODE_ENV !== 'production';

  return createDodoPayments({
    apiKey: envVars.DODO_PAYMENTS_API_KEY,
    isSandbox,
    debug: isSandbox,
  });
};

export {
  DodoPaymentsProvider,
  type DodoPaymentsMetadata,
  type DodoPaymentsOptions,
  type DodoPaymentsRawEvents,
} from './dodopayments-provider';
