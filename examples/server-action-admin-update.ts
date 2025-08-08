// Server Action example: Admin-only mutation using service role (secure server-side)
// When to use: mutations that require elevated privileges beyond a single user's RLS.
// Reference: Validate user and inputs in Server Actions; arguments must be treated as hostile [^1].

"use server"

import { z } from "zod"
import { createServiceRoleClient } from "@/lib/supabase"

const UpdateUserRoleInput = z.object({
  userId: z.string().uuid(),
  role: z.enum(["admin", "office", "aesthetician", "consultant"]),
})

// In real usage, ensure the caller is admin (e.g., via session or a prior admin-only route).
export async function updateUserRoleAction(input: unknown) {
  // 1) Validate input
  const parsed = UpdateUserRoleInput.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: "Invalid input" }
  }
  const { userId, role } = parsed.data

  // 2) Perform privileged update with service role
  const sr = createServiceRoleClient()

  // Update profile table
  const { data, error } = await sr
    .from("user_profiles")
    .update({ role, updated_at: new Date().toISOString() })
    .eq("id", userId)
    .select()
    .single()

  if (error) {
    return { ok: false, error: error.message }
  }

  // 3) Optionally mirror to auth metadata
  try {
    await sr.auth.admin.updateUserById(userId, {
      user_metadata: { role },
    })
  } catch {
    // Non-fatal: you may want to log this
  }

  return { ok: true, user: data }
}
