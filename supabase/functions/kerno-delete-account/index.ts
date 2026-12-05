import { createClient } from "npm:@supabase/supabase-js@2";

const allowedOrigins = new Set([
  "https://kernomus.vercel.app",
  "https://kerno-drab.vercel.app",
  "https://kerno-zarr-devs-projects.vercel.app",
  "https://kerno-git-main-zarr-devs-projects.vercel.app",
  "https://kerno-g84gy3vqv-zarr-devs-projects.vercel.app",
  "https://kerno-git-fix-auth-lifecycle-desktop-gate-zarr-devs-projects.vercel.app",
  "https://kerno-j0qygivpn-zarr-devs-projects.vercel.app",
]);
const isLocalOrigin = (origin: string) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
const isKernoPreviewOrigin = (origin: string) =>
  /^https:\/\/kerno-[a-z0-9-]+-zarr-devs-projects\.vercel\.app$/.test(origin);
const isAllowedOrigin = (origin: string) =>
  allowedOrigins.has(origin) || isLocalOrigin(origin) || isKernoPreviewOrigin(origin);

function headersFor(origin: string) {
  return {
    "Access-Control-Allow-Origin": isAllowedOrigin(origin) ? origin : "https://kernomus.vercel.app",
    "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
    "Cache-Control": "no-store",
  };
}

function json(origin: string, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...headersFor(origin), "Content-Type": "application/json" },
  });
}

function readAdminKey(): string {
  // Prefer the legacy JWT service-role key for compatibility with supabase-js
  // Auth Admin endpoints. Never return this key to a client.
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (legacy) return legacy;

  const secretMap = Deno.env.get("SUPABASE_SECRET_KEYS") || "";
  if (!secretMap) return "";
  try {
    const parsed = JSON.parse(secretMap);
    const value = parsed.default || Object.values(parsed)[0];
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") || "";
  const allowed = isAllowedOrigin(origin);

  if (request.method === "OPTIONS") {
    if (!allowed) return new Response("Forbidden origin", { status: 403 });
    return new Response("ok", { headers: headersFor(origin) });
  }
  if (!allowed) return json(origin, { error: "Origin not allowed." }, 403);
  if (request.method !== "POST") return json(origin, { error: "Method not allowed." }, 405);

  const authHeader = request.headers.get("authorization") || "";
  const token = authHeader.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return json(origin, { error: "A signed-in session is required." }, 401);

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(origin, { error: "Invalid request body." }, 400);
  }
  if (body.confirmation !== "DELETE") {
    return json(origin, { error: "Account deletion confirmation is required." }, 400);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const publicKeysRaw = Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "";
  let publishableKey = Deno.env.get("SUPABASE_ANON_KEY") || "";
  if (publicKeysRaw) {
    try {
      const parsed = JSON.parse(publicKeysRaw);
      const value = parsed.default || Object.values(parsed)[0];
      if (typeof value === "string") publishableKey = value;
    } catch {
      // Keep the legacy anon key as a compatibility fallback.
    }
  }

  const adminKey = readAdminKey();
  if (!supabaseUrl || !publishableKey || !adminKey) {
    console.error("Kerno delete-account environment is incomplete.");
    return json(origin, { error: "Account deletion service is not configured." }, 503);
  }

  const userClient = createClient(supabaseUrl, publishableKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) {
    return json(origin, { error: "Your session is invalid or expired. Sign in again." }, 401);
  }

  // Require a recent sign-in before this irreversible operation. This avoids
  // account deletion from a long-lived unattended browser session.
  const lastSignInAt = userData.user.last_sign_in_at
    ? new Date(userData.user.last_sign_in_at).getTime()
    : 0;
  const recentWindowMs = 15 * 60 * 1000;
  if (!Number.isFinite(lastSignInAt) || lastSignInAt <= 0 || Date.now() - lastSignInAt > recentWindowMs) {
    return json(origin, {
      error: "For account safety, sign in again within 15 minutes before deleting your Kerno account.",
      code: "recent_login_required",
    }, 403);
  }

  const userId = userData.user.id;
  const admin = createClient(supabaseUrl, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // All profile objects are stored under this authenticated user's UUID prefix.
  // Do not accept storage paths from the browser.
  try {
    const bucket = admin.storage.from("kerno-avatars");
    const pageSize = 100;
    while (true) {
      const { data: items, error } = await bucket.list(userId, { limit: pageSize, offset: 0 });
      if (error) throw error;
      const names = (items || [])
        .filter((item) => item && item.name && item.id)
        .map((item) => userId + "/" + item.name);
      if (names.length === 0) break;
      const { error: removeError } = await bucket.remove(names);
      if (removeError) throw removeError;
      if (!items || items.length < pageSize) break;
    }
  } catch (error) {
    console.error("Kerno avatar cleanup failed:", error);
    return json(origin, {
      error: "Could not remove profile media. The account was not deleted; please retry.",
    }, 500);
  }

  const { error: deleteError } = await admin.auth.admin.deleteUser(userId, false);
  if (deleteError) {
    console.error("Kerno Auth deletion failed:", deleteError);
    return json(origin, {
      error: "Supabase could not delete this account. Please retry or contact support.",
    }, 500);
  }

  return json(origin, { success: true });
});
