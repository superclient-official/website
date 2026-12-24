import { NextResponse } from "next/server";
import { getSession } from "./auth";

/** Returns the session for any signed-in Discord user, otherwise a ready-to-return 401 response. */
export async function requireUserApi() {
  const session = await getSession();
  if (!session) {
    return { session: null, response: NextResponse.json({ error: "Not signed in." }, { status: 401 }) } as const;
  }
  return { session, response: null } as const;
}

/** Returns the session when the caller is a signed-in admin, otherwise a ready-to-return error response. */
export async function requireAdminApi() {
  const session = await getSession();
  if (!session) {
    return { session: null, response: NextResponse.json({ error: "Not signed in." }, { status: 401 }) } as const;
  }
  if (!session.isAdmin) {
    return { session: null, response: NextResponse.json({ error: "Admin access required." }, { status: 403 }) } as const;
  }
  return { session, response: null } as const;
}
