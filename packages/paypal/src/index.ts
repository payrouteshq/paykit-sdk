import { validateRequiredKeys } from '@paykit-sdk/core';
import { PayPalOptions, PayPalProvider } from './paypal-provider';

export const paypal = () => {
  const envVars = validateRequiredKeys(
    ['PAYPAL_CLIENT_ID', 'PAYPAL_CLIENT_SECRET', 'PAYPAL_SANDBOX'],
    process.env,
    'Missing required environment variables: {keys}',
  );

  return new PayPalProvider({
    clientId: envVars.PAYPAL_CLIENT_ID,
    clientSecret: envVars.PAYPAL_CLIENT_SECRET,
    isSandbox: envVars.PAYPAL_SANDBOX === 'true',
    debug: envVars.PAYPAL_SANDBOX === 'true',
  });
};

export const createPayPal = (config: PayPalOptions) => {
  return new PayPalProvider(config);
};
