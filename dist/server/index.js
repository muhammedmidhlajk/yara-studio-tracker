export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/designers" && request.method === "POST") {
      return createDesigner(request, env);
    }

    if (env.ASSETS && typeof env.ASSETS.fetch === "function") {
      return env.ASSETS.fetch(request);
    }

    return new Response("YARA OFFICIAL Studio Tracker", {
      status: 200,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};

async function createDesigner(request, env) {
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json; charset=utf-8" },
    });

  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SECRET_KEY) {
    return json({ error: "Designer account service is not configured." }, 503);
  }

  const authorization = request.headers.get("authorization") || "";
  if (!authorization.startsWith("Bearer ")) {
    return json({ error: "Please sign in as a YARA administrator." }, 401);
  }

  const publicHeaders = {
    apikey: env.SUPABASE_PUBLISHABLE_KEY,
    authorization,
  };
  const userResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, {
    headers: publicHeaders,
  });
  if (!userResponse.ok) {
    return json({ error: "Your administrator session has expired. Please sign in again." }, 401);
  }
  const currentUser = await userResponse.json();
  const profileResponse = await fetch(
    `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(currentUser.id)}&select=role`,
    { headers: publicHeaders },
  );
  const profiles = profileResponse.ok ? await profileResponse.json() : [];
  if (profiles[0]?.role !== "admin") {
    return json({ error: "Only a YARA administrator can add designers." }, 403);
  }

  let input;
  try {
    input = await request.json();
  } catch {
    return json({ error: "Invalid designer details." }, 400);
  }
  const name = String(input.name || "").trim();
  const email = String(input.email || "").trim().toLowerCase();
  const password = String(input.password || "");
  if (!name) return json({ error: "Enter the designer full name." }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ error: "Enter a valid designer email address." }, 400);
  }
  if (password.length < 8) {
    return json({ error: "Use a password with at least 8 characters." }, 400);
  }

  const adminHeaders = {
    apikey: env.SUPABASE_SECRET_KEY,
    authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
    "content-type": "application/json",
  };
  const createResponse = await fetch(`${env.SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: adminHeaders,
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: name },
    }),
  });
  const created = await createResponse.json().catch(() => ({}));
  if (!createResponse.ok) {
    const message = created.msg || created.message || created.error_description;
    return json({ error: message || "Could not create the designer account." }, createResponse.status);
  }

  const profileUpdate = await fetch(
    `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(created.id)}`,
    {
      method: "PATCH",
      headers: { ...adminHeaders, Prefer: "return=minimal" },
      body: JSON.stringify({
        display_name: name,
        login_email: email,
        role: "designer",
        updated_at: new Date().toISOString(),
      }),
    },
  );
  if (!profileUpdate.ok) {
    return json({ error: "The account was created, but its designer profile could not be prepared." }, 500);
  }

  return json({ id: created.id, email, display_name: name }, 201);
}
