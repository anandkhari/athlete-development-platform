"use client";

import { usePathname } from "next/navigation";

/**
 * Returns the base path for session pages so links stay inside the
 * current area: /admin/sessions when used in the admin dashboard,
 * /coach/sessions otherwise.
 */
export function useSessionsBase() {
  const pathname = usePathname() || "";
  return pathname.startsWith("/admin") ? "/admin/sessions" : "/coach/sessions";
}
