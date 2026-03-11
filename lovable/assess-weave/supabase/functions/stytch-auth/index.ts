import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface StytchSessionResponse {
  member_session: {
    member_session_id: string;
    member_id: string;
    organization_id: string;
    started_at: string;
    last_accessed_at: string;
    expires_at: string;
    authentication_factors: Array<{
      type: string;
      delivery_method: string;
      last_authenticated_at: string;
    }>;
    custom_claims: Record<string, unknown>;
  };
  member: {
    member_id: string;
    organization_id: string;
    name: string;
    email_address: string;
    status: string;
    created_at: string;
  };
  organization: {
    organization_id: string;
    organization_name: string;
    organization_slug: string;
  };
}

interface StytchErrorResponse {
  status_code: number;
  error_type: string;
  error_message: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { session_token, session_jwt, action } = await req.json();

    const stytchProjectId = Deno.env.get("STYTCH_PROJECT_ID");
    const stytchSecret = Deno.env.get("STYTCH_SECRET");
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!stytchProjectId || !stytchSecret) {
      console.error("Missing Stytch credentials");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!supabaseUrl || !supabaseServiceKey) {
      console.error("Missing Supabase credentials");
      return new Response(
        JSON.stringify({ error: "Server configuration error" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Initialize Supabase admin client
    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

    // Determine Stytch API base URL (B2B uses different endpoint)
    const stytchApiBase = stytchProjectId.startsWith("project-test-")
      ? "https://test.stytch.com"
      : "https://api.stytch.com";

    const authHeader = btoa(`${stytchProjectId}:${stytchSecret}`);

    // Handle different actions
    switch (action) {
      case "validate_session": {
        if (!session_token && !session_jwt) {
          return new Response(
            JSON.stringify({ error: "Session token or JWT required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Authenticate session with Stytch B2B
        const stytchResponse = await fetch(
          `${stytchApiBase}/v1/b2b/sessions/authenticate`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Basic ${authHeader}`,
            },
            body: JSON.stringify({
              session_token,
              session_jwt,
              session_duration_minutes: 60,
            }),
          }
        );

        if (!stytchResponse.ok) {
          const errorData: StytchErrorResponse = await stytchResponse.json();
          console.error("Stytch session validation failed:", errorData);
          return new Response(
            JSON.stringify({ 
              error: "Session validation failed",
              details: errorData.error_message 
            }),
            { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        const sessionData: StytchSessionResponse = await stytchResponse.json();

        // Find or create the user and tenant in Supabase
        const { member, organization, member_session } = sessionData;

        // Look up tenant by stytch_org_id
        let { data: tenant, error: tenantError } = await supabaseAdmin
          .from("tenants")
          .select("id, name")
          .eq("stytch_org_id", organization.organization_id)
          .single();

        if (tenantError && tenantError.code !== "PGRST116") {
          console.error("Tenant lookup error:", tenantError);
        }

        // Create tenant if it doesn't exist
        if (!tenant) {
          const { data: newTenant, error: createTenantError } = await supabaseAdmin
            .from("tenants")
            .insert({
              name: organization.organization_name,
              stytch_org_id: organization.organization_id,
              sso_enabled: true,
            })
            .select("id, name")
            .single();

          if (createTenantError) {
            console.error("Failed to create tenant:", createTenantError);
            return new Response(
              JSON.stringify({ error: "Failed to provision organization" }),
              { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
          tenant = newTenant;
        }

        // Parse member name
        const nameParts = (member.name || "").split(" ");
        const firstName = nameParts[0] || null;
        const lastName = nameParts.slice(1).join(" ") || null;

        // Check if user exists in auth.users by email
        const { data: existingUsers, error: userLookupError } = await supabaseAdmin.auth.admin.listUsers();
        
        let userId: string;
        const existingUser = existingUsers?.users?.find(u => u.email === member.email_address);

        if (existingUser) {
          userId = existingUser.id;
        } else {
          // Create user in Supabase auth
          const { data: newUser, error: createUserError } = await supabaseAdmin.auth.admin.createUser({
            email: member.email_address,
            email_confirm: true, // Auto-confirm since Stytch already verified
            user_metadata: {
              first_name: firstName,
              last_name: lastName,
              stytch_member_id: member.member_id,
            },
          });

          if (createUserError) {
            console.error("Failed to create user:", createUserError);
            return new Response(
              JSON.stringify({ error: "Failed to provision user" }),
              { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
            );
          }
          userId = newUser.user.id;
        }

        // Ensure profile exists
        const { data: existingProfile } = await supabaseAdmin
          .from("profiles")
          .select("id")
          .eq("user_id", userId)
          .single();

        if (!existingProfile) {
          await supabaseAdmin.from("profiles").insert({
            user_id: userId,
            tenant_id: tenant.id,
            email: member.email_address,
            first_name: firstName,
            last_name: lastName,
          });
        }

        // Ensure organization membership exists
        const { data: existingMembership } = await supabaseAdmin
          .from("organization_memberships")
          .select("id")
          .eq("user_id", userId)
          .eq("tenant_id", tenant.id)
          .single();

        if (!existingMembership) {
          await supabaseAdmin.from("organization_memberships").insert({
            user_id: userId,
            tenant_id: tenant.id,
            stytch_member_id: member.member_id,
            role: "member",
            is_active: true,
          });
        }

        // Generate Supabase session for the user with custom claims
        const { data: sessionDataSupabase, error: sessionError } = await supabaseAdmin.auth.admin.generateLink({
          type: "magiclink",
          email: member.email_address,
        });

        if (sessionError) {
          console.error("Failed to generate session:", sessionError);
          return new Response(
            JSON.stringify({ error: "Failed to create session" }),
            { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            user_id: userId,
            tenant_id: tenant.id,
            tenant_name: tenant.name,
            email: member.email_address,
            first_name: firstName,
            last_name: lastName,
            stytch_session: {
              expires_at: member_session.expires_at,
              organization_id: organization.organization_id,
              organization_name: organization.organization_name,
            },
            // Return the magic link token for client-side session creation
            verification_token: sessionDataSupabase.properties?.hashed_token,
          }),
          { 
            status: 200, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }

      case "switch_organization": {
        // Handle switching between organizations for multi-org users
        const { target_organization_id, user_id } = await req.json();

        if (!target_organization_id || !user_id) {
          return new Response(
            JSON.stringify({ error: "Organization ID and user ID required" }),
            { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Verify user has membership in target organization
        const { data: membership, error: membershipError } = await supabaseAdmin
          .from("organization_memberships")
          .select("id, tenant_id, role")
          .eq("user_id", user_id)
          .eq("is_active", true)
          .single();

        if (membershipError || !membership) {
          return new Response(
            JSON.stringify({ error: "No active membership found" }),
            { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        // Get tenant details
        const { data: tenant } = await supabaseAdmin
          .from("tenants")
          .select("id, name, stytch_org_id")
          .eq("stytch_org_id", target_organization_id)
          .single();

        if (!tenant) {
          return new Response(
            JSON.stringify({ error: "Organization not found" }),
            { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
          );
        }

        return new Response(
          JSON.stringify({
            success: true,
            active_tenant_id: tenant.id,
            tenant_name: tenant.name,
            role: membership.role,
          }),
          { 
            status: 200, 
            headers: { ...corsHeaders, "Content-Type": "application/json" } 
          }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: "Invalid action" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
    }
  } catch (error) {
    console.error("Stytch auth error:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
