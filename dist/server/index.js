export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/designers" && request.method === "POST") {
      return createDesigner(request, env);
    }
    const designerDelete = url.pathname.match(/^\/api\/designers\/([0-9a-f-]+)$/i);
    if (designerDelete && request.method === "DELETE") {
      return deleteDesigner(request, env, designerDelete[1]);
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
  const userId = String(input.userId || "").trim().toLowerCase();
  const email = `${userId}@designer.yaraofficial.com`;
  const password = String(input.password || "");
  if (!name) return json({ error: "Enter the designer full name." }, 400);
  if (!/^[a-z0-9._-]{3,32}$/.test(userId)) {
    return json({ error: "Use 3 to 32 letters, numbers, dots, underscores, or hyphens for the User ID." }, 400);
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
    if (String(message || "").toLowerCase().includes("already")) {
      return json({ error: "This User ID already exists. Choose another User ID." }, 409);
    }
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

  return json({ id: created.id, user_id: userId, display_name: name }, 201);
}

async function deleteDesigner(request, env, designerId) {
  const json = (body, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "content-type": "application/json; charset=utf-8" },
    });

  if (!env.SUPABASE_URL || !env.SUPABASE_PUBLISHABLE_KEY || !env.SUPABASE_SECRET_KEY) {
    return json({ error: "Designer account service is not configured." }, 503);
  }
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(designerId)) {
    return json({ error: "Invalid designer account." }, 400);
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
  if (currentUser.id === designerId) {
    return json({ error: "The active administrator account cannot be deleted here." }, 400);
  }
  const profileResponse = await fetch(
    `${env.SUPABASE_URL}/rest/v1/profiles?id=eq.${encodeURIComponent(currentUser.id)}&select=role`,
    { headers: publicHeaders },
  );
  const profiles = profileResponse.ok ? await profileResponse.json() : [];
  if (profiles[0]?.role !== "admin") {
    return json({ error: "Only a YARA administrator can delete designers." }, 403);
  }

  const adminHeaders = {
    apikey: env.SUPABASE_SECRET_KEY,
    authorization: `Bearer ${env.SUPABASE_SECRET_KEY}`,
    "content-type": "application/json",
  };
  const taskDelete = await fetch(
    `${env.SUPABASE_URL}/rest/v1/tasks?designer_id=eq.${encodeURIComponent(designerId)}`,
    { method: "DELETE", headers: { ...adminHeaders, Prefer: "return=minimal" } },
  );
  if (!taskDelete.ok) {
    return json({ error: "The designer's assigned tasks could not be deleted." }, 500);
  }

  const accountDelete = await fetch(
    `${env.SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(designerId)}`,
    { method: "DELETE", headers: adminHeaders },
  );
  if (!accountDelete.ok) {
    const failure = await accountDelete.json().catch(() => ({}));
    return json({ error: failure.message || failure.msg || "The designer account could not be deleted." }, accountDelete.status);
  }

  return json({ deleted: true, id: designerId });
}
