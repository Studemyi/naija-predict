import type { SupabaseClient } from "@supabase/supabase-js";

export type AuditAction =
  | "withdrawal_approve"
  | "withdrawal_reject"
  | "user_edit"
  | "void_prediction"
  | "bulk_void_predictions"
  | "market_settle"
  | "market_void";

/**
 * Insert an admin audit log entry. Call after successful admin action.
 * Uses the same supabase client (with admin session) so RLS allows insert for admin.
 */
export async function logAdminAction(
  supabase: SupabaseClient,
  adminUserId: string,
  action: AuditAction,
  options?: {
    entityType?: string;
    entityId?: string;
    details?: Record<string, unknown>;
  }
): Promise<void> {
  await supabase.from("admin_audit_log").insert({
    admin_user_id: adminUserId,
    action,
    entity_type: options?.entityType ?? null,
    entity_id: options?.entityId ?? null,
    details: options?.details ?? {}
  });
}
