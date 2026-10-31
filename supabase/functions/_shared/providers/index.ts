import type { PaymentProviderId } from "../payment.ts";
import type { PaymentProviderAdapter } from "./types.ts";
import { mockAdapter } from "./mock.ts";
import { mvolaAdapter } from "./mvola.ts";
import { orangeAdapter } from "./orange.ts";
import { airtelAdapter } from "./airtel.ts";

export const providerRegistry: Record<PaymentProviderId, PaymentProviderAdapter> = {
  mock: mockAdapter,
  mvola: mvolaAdapter,
  orange: orangeAdapter,
  airtel: airtelAdapter,
};

export function getProvider(
  provider: PaymentProviderId,
): PaymentProviderAdapter {
  return providerRegistry[provider];
}
