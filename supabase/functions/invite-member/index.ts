import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const { email, project_id, project_name } = await req.json();

    if (!email || !project_id || !project_name) {
      return new Response(
        JSON.stringify({ error: "email, project_id, and project_name are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Verify the caller is an authenticated user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );

    const supabaseUser = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      { global: { headers: { Authorization: authHeader } } }
    );

    // Verify caller identity
    const { data: { user }, error: userError } = await supabaseUser.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Confirm the caller owns the project
    const { data: project, error: projectError } = await supabaseAdmin
      .from("projects")
      .select("id, user_id")
      .eq("id", project_id)
      .eq("user_id", user.id)
      .single();

    if (projectError || !project) {
      return new Response(
        JSON.stringify({ error: "Project not found or you are not the owner" }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const siteUrl = Deno.env.get("SITE_URL") ?? "http://localhost:5173";
    const resendApiKey = Deno.env.get("RESEND_API_KEY");

    // ── Path A: Resend (reliable, recommended) ──────────────────────────────
    if (resendApiKey) {
      const emailRes = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${resendApiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: "QA Test Manager <onboarding@resend.dev>",
          to: [email],
          subject: `You've been invited to "${project_name}"`,
          html: `
            <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
              <h2 style="color:#1e293b">You're invited!</h2>
              <p style="color:#475569">
                <strong>${user.email}</strong> has added you as a member of the project
                <strong>${project_name}</strong> on QA Test Case Manager.
              </p>
              <a href="${siteUrl}/login"
                 style="display:inline-block;margin-top:16px;padding:12px 24px;
                        background:#7c3aed;color:#fff;border-radius:8px;
                        text-decoration:none;font-weight:600">
                Open QA Test Manager
              </a>
              <p style="color:#94a3b8;font-size:12px;margin-top:24px">
                If you don't have an account yet, sign up with this email address.
              </p>
            </div>
          `,
        }),
      });

      if (!emailRes.ok) {
        const body = await emailRes.json();
        return new Response(
          JSON.stringify({ error: `Resend error: ${body.message ?? emailRes.statusText}` }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      return new Response(
        JSON.stringify({ success: true, message: `Invite email sent to ${email}` }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // ── Path B: Supabase built-in invite (fallback, rate-limited) ───────────
    const { error: inviteError } = await supabaseAdmin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${siteUrl}/login`,
      data: { invited_to_project: project_id, project_name },
    });

    if (inviteError) {
      const msg = inviteError.message?.toLowerCase() ?? "";
      if (msg.includes("already registered") || msg.includes("already been registered") || msg.includes("already exists")) {
        return new Response(
          JSON.stringify({ already_registered: true }),
          { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      return new Response(
        JSON.stringify({ error: inviteError.message }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ success: true, message: `Invite email sent to ${email}` }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err) {
    return new Response(
      JSON.stringify({ error: String(err) }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
