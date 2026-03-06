import crypto from "crypto";

/** Paystack API base URL for initialize, verify, etc. */
export const PAYSTACK_API_BASE_URL = "https://api.paystack.co";

/**
 * Verify the x-paystack-signature header against the raw request body.
 * Uses PAYSTACK_WEBHOOK_SECRET if set, otherwise PAYSTACK_SECRET_KEY.
 */
export function verifyPaystackSignature(
  payload: string,
  signature: string | null
): boolean {
  const secret =
    process.env.PAYSTACK_WEBHOOK_SECRET || process.env.PAYSTACK_SECRET_KEY;
  if (!secret || !signature) return false;
  const hash = crypto
    .createHmac("sha512", secret)
    .update(payload)
    .digest("hex");
  return hash === signature;
}
