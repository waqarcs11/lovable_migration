import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.53.0";
import { SecureTokenManager } from "../_shared/secure-token-manager.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

// Use the shared SecureTokenManager for GitHub token encryption (same as Jira)
// This uses Web Crypto API with AES-GCM and random IV per encryption
async function decryptToken(encryptedToken: string): Promise<string> {
  return await SecureTokenManager.decryptToken(encryptedToken);
}

async function encryptToken(token: string): Promise<string> {
  return await SecureTokenManager.encryptToken(token);
}

// Generate YAML from playbook data
function generatePlaybookYaml(playbook: any, modules: any[]): string {
  const lines: string[] = [
    `# Playbook: ${playbook.title}`,
    `# Generated: ${new Date().toISOString()}`,
    "",
    "playbook:",
    `  id: "${playbook.id}"`,
    `  title: "${escapeYaml(playbook.title)}"`,
    `  description: "${escapeYaml(playbook.description)}"`,
    `  category: "${playbook.category}"`,
    `  industry: "${playbook.industry || 'general'}"`,
    `  status: "${playbook.status}"`,
    `  estimated_time: "${playbook.estimated_time || ''}"`,
    `  is_template: ${playbook.is_template || false}`,
    `  sort_order: ${playbook.sort_order || 0}`,
    "",
    "modules:",
  ];

  const sortedModules = modules.sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0));
  
  for (const mod of sortedModules) {
    lines.push(`  - module_id: "${mod.module_id}"`);
    lines.push(`    module_name: "${escapeYaml(mod.module_name)}"`);
    lines.push(`    category: "${mod.category}"`);
    lines.push(`    sort_order: ${mod.sort_order || 0}`);
    if (mod.description) lines.push(`    description: "${escapeYaml(mod.description)}"`);
    if (mod.outcome) lines.push(`    outcome: "${escapeYaml(mod.outcome)}"`);
    if (mod.documentation) lines.push(`    documentation: |`);
    if (mod.documentation) {
      mod.documentation.split('\n').forEach((line: string) => {
        lines.push(`      ${line}`);
      });
    }
    if (mod.example_output) lines.push(`    example_output: |`);
    if (mod.example_output) {
      mod.example_output.split('\n').forEach((line: string) => {
        lines.push(`      ${line}`);
      });
    }
    lines.push("");
  }

  return lines.join("\n");
}

// Generate YAML from assessment snapshot - metadata only, documentation in separate MD files
function generateAssessmentYaml(snapshot: any, versionTag: string, tenantId: string, notes?: string): string {
  const lines: string[] = [
    `# Assessment: ${tenantId}`,
    `# Version: ${versionTag}`,
    `# Published: ${snapshot.published_at}`,
    `# This file tracks module scores. Documentation is in modules/{id}/*.md`,
    "",
    "assessment:",
    `  tenant_id: "${tenantId}"`,
    `  version_tag: "${versionTag}"`,
    `  published_at: "${snapshot.published_at}"`,
    notes ? `  notes: "${escapeYaml(notes)}"` : "",
    "",
    "modules:",
  ];

  for (const mod of snapshot.modules) {
    lines.push(`  - id: "${mod.id}"`);
    lines.push(`    name: "${escapeYaml(mod.name)}"`);
    lines.push(`    category: "${mod.category}"`);
    lines.push(`    existence: ${mod.existence}`);
    lines.push(`    execution: ${mod.execution}`);
    lines.push(`    completed: ${mod.completed}`);
    // Link to documentation files
    if (mod.documentation) {
      lines.push(`    documentation_file: "modules/${mod.id}/documentation.md"`);
    }
    if (mod.notes) {
      lines.push(`    notes_file: "modules/${mod.id}/notes.md"`);
    }
    // Source playbook linkage for lineage tracking
    if (mod.source_playbook_id) {
      lines.push(`    source_playbook_id: "${mod.source_playbook_id}"`);
    }
    if (mod.source_module_id) {
      lines.push(`    source_module_id: "${mod.source_module_id}"`);
    }
  }

  return lines.filter(l => l !== "").join("\n") + "\n";
}

// Generate module documentation as Markdown
function generateModuleDocMd(mod: any): string {
  const lines: string[] = [
    `# ${mod.name}`,
    "",
    `**Category:** ${mod.category}`,
    `**Module ID:** ${mod.id}`,
    "",
  ];

  if (mod.source_playbook_id) {
    lines.push(`> Source Playbook: \`${mod.source_playbook_id}\` / Module: \`${mod.source_module_id || mod.id}\``);
    lines.push("");
  }

  lines.push("## Documentation");
  lines.push("");
  lines.push(mod.documentation || "_No documentation provided._");
  lines.push("");

  return lines.join("\n");
}

// Generate module notes as Markdown
function generateModuleNotesMd(mod: any): string {
  const lines: string[] = [
    `# Notes: ${mod.name}`,
    "",
    mod.notes || "_No notes._",
    "",
  ];

  return lines.join("\n");
}

function escapeYaml(str: string): string {
  if (!str) return "";
  return str.replace(/"/g, '\\"').replace(/\n/g, "\\n");
}

// Parse YAML back to playbook data
function parsePlaybookYaml(yamlContent: string): { playbook: any; modules: any[] } {
  // Simple YAML parser for our structured format
  const lines = yamlContent.split("\n");
  const playbook: any = {};
  const modules: any[] = [];
  let currentModule: any = null;
  let inModules = false;
  let inMultiline = false;
  let multilineField = "";
  let multilineContent: string[] = [];

  for (const line of lines) {
    // Skip comments and empty lines
    if (line.trim().startsWith("#") || line.trim() === "") {
      if (inMultiline && line.trim() === "") continue;
      continue;
    }

    // Check for multiline end
    if (inMultiline) {
      if (line.startsWith("      ")) {
        multilineContent.push(line.substring(6));
        continue;
      } else {
        if (currentModule) {
          currentModule[multilineField] = multilineContent.join("\n");
        }
        inMultiline = false;
        multilineContent = [];
      }
    }

    if (line.startsWith("modules:")) {
      inModules = true;
      continue;
    }

    if (line.startsWith("  - module_id:")) {
      if (currentModule) modules.push(currentModule);
      currentModule = {};
      const value = line.split(": ")[1]?.replace(/"/g, "").trim();
      currentModule.module_id = value;
      continue;
    }

    if (inModules && currentModule && line.startsWith("    ")) {
      const match = line.match(/^\s+(\w+):\s*(.*)$/);
      if (match) {
        const key = match[1];
        let value = match[2];
        
        if (value === "|") {
          inMultiline = true;
          multilineField = key;
          multilineContent = [];
        } else {
          value = value.replace(/^"/, "").replace(/"$/, "").replace(/\\n/g, "\n").replace(/\\"/g, '"');
          if (key === "sort_order") {
            currentModule[key] = parseInt(value) || 0;
          } else {
            currentModule[key] = value;
          }
        }
      }
      continue;
    }

    if (!inModules && line.startsWith("  ")) {
      const match = line.match(/^\s+(\w+):\s*(.*)$/);
      if (match) {
        const key = match[1];
        let value = match[2].replace(/^"/, "").replace(/"$/, "").replace(/\\n/g, "\n").replace(/\\"/g, '"');
        
        if (key === "sort_order") {
          playbook[key] = parseInt(value) || 0;
        } else if (key === "is_template") {
          playbook[key] = value === "true";
        } else {
          playbook[key] = value;
        }
      }
    }
  }

  // Don't forget the last module
  if (currentModule) {
    if (inMultiline) {
      currentModule[multilineField] = multilineContent.join("\n");
    }
    modules.push(currentModule);
  }

  return { playbook, modules };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { action, ...params } = await req.json();
    // Log action only - don't log params which may contain tokens
    console.log(`GitHub sync action: ${action}`);

    switch (action) {
      case "test_connection": {
        // Test GitHub token and repository access before saving
        const { repositoryOwner, repositoryName, accessToken, defaultBranch } = params;
        
        // Log repository info without exposing tokens
        console.log(`Testing GitHub connection for repository`);
        
        // First, test if the token is valid by checking the authenticated user
        const userRes = await fetch("https://api.github.com/user", {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: "application/vnd.github.v3+json",
          },
        });
        
        if (!userRes.ok) {
          const errorText = await userRes.text();
          console.error("GitHub user auth failed:", userRes.status);
          
          if (userRes.status === 401) {
            return new Response(JSON.stringify({ 
              success: false, 
              error: "Invalid token",
              details: "The Personal Access Token is invalid or has expired. Please generate a new Classic PAT with 'repo' scope."
            }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          
          return new Response(JSON.stringify({ 
            success: false, 
            error: "Authentication failed",
            details: `GitHub API returned: ${userRes.status}`
          }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        
        const githubUser = await userRes.json();
        // Log success without exposing username
        console.log(`GitHub authentication successful`);
        
        // Now test repository access
        const repoRes = await fetch(
          `https://api.github.com/repos/${repositoryOwner}/${repositoryName}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );
        
        if (!repoRes.ok) {
          const errorText = await repoRes.text();
          console.error("GitHub repo access failed:", repoRes.status, errorText);
          
          if (repoRes.status === 404) {
            return new Response(JSON.stringify({ 
              success: false, 
              error: "Repository not found",
              details: `Cannot access repository '${repositoryOwner}/${repositoryName}'. Check that the repository exists and your token has 'repo' scope.`
            }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          
          if (repoRes.status === 403) {
            return new Response(JSON.stringify({ 
              success: false, 
              error: "Access denied",
              details: "Your token doesn't have permission to access this repository. Ensure the Classic PAT has 'repo' scope."
            }), {
              status: 400,
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          
          return new Response(JSON.stringify({ 
            success: false, 
            error: "Repository access failed",
            details: `GitHub API returned: ${repoRes.status} - ${errorText}`
          }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }
        
        const repoData = await repoRes.json();
        
        // Verify branch exists
        const branchRes = await fetch(
          `https://api.github.com/repos/${repositoryOwner}/${repositoryName}/branches/${defaultBranch || 'main'}`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );
        
        if (!branchRes.ok) {
          console.warn(`Branch '${defaultBranch || 'main'}' not found, will be created on first push`);
        }
        
        // Check write access
        const hasWriteAccess = repoData.permissions?.push === true;
        
        return new Response(JSON.stringify({ 
          success: true,
          githubUser: githubUser.login,
          repository: repoData.full_name,
          isPrivate: repoData.private,
          hasWriteAccess,
          branchExists: branchRes.ok,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "save_connection": {
        const { connectionType, repositoryOwner, repositoryName, accessToken, defaultBranch } = params;
        
        // Get user's tenant
        const { data: profile } = await supabase
          .from("profiles")
          .select("tenant_id")
          .eq("user_id", user.id)
          .single();

        if (!profile) {
          return new Response(JSON.stringify({ error: "Profile not found" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const encryptedToken = await encryptToken(accessToken);

        // Upsert connection
        const { data, error } = await supabase
          .from("github_connections")
          .upsert({
            tenant_id: profile.tenant_id,
            user_id: user.id,
            connection_type: connectionType,
            repository_owner: repositoryOwner,
            repository_name: repositoryName,
            access_token: encryptedToken,
            default_branch: defaultBranch || "main",
            updated_at: new Date().toISOString(),
          }, {
            onConflict: "tenant_id,connection_type",
          })
          .select()
          .single();

        if (error) {
          console.error("Error saving connection:", error);
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ success: true, connection: { ...data, access_token: "[ENCRYPTED]" } }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "publish_playbook": {
        const { playbookId, versionTag, connectionType, notes } = params;

        // Get playbook and modules
        const { data: playbook, error: pbError } = await supabase
          .from("playbooks")
          .select("*")
          .eq("id", playbookId)
          .single();

        if (pbError || !playbook) {
          return new Response(JSON.stringify({ error: "Playbook not found" }), {
            status: 404,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const { data: modules } = await supabase
          .from("playbook_modules")
          .select("*")
          .eq("playbook_id", playbookId)
          .order("sort_order");

        // Get GitHub connection
        const { data: profile } = await supabase
          .from("profiles")
          .select("tenant_id")
          .eq("user_id", user.id)
          .single();

        const { data: connection } = await supabase
          .from("github_connections")
          .select("*")
          .eq("tenant_id", profile?.tenant_id)
          .eq("connection_type", connectionType)
          .single();

        if (!connection) {
          return new Response(JSON.stringify({ error: "GitHub connection not found for this type" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const token = await decryptToken(connection.access_token);
        const yamlContent = generatePlaybookYaml(playbook, modules || []);
        
        // Sanitize filename
        const filename = `playbooks/${playbook.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.yaml`;
        
        // Check if file exists
        const existingFileRes = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/contents/${filename}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );
        
        let sha: string | undefined;
        if (existingFileRes.ok) {
          const existingFile = await existingFileRes.json();
          sha = existingFile.sha;
        }

        // Create or update file
        const commitMessage = `Publish playbook: ${playbook.title} (${versionTag})`;
        const createFileRes = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/contents/${filename}`,
          {
            method: "PUT",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: commitMessage,
              content: btoa(unescape(encodeURIComponent(yamlContent))),
              branch: connection.default_branch,
              ...(sha ? { sha } : {}),
            }),
          }
        );

        if (!createFileRes.ok) {
          const error = await createFileRes.text();
          console.error("GitHub API error:", error);
          return new Response(JSON.stringify({ error: `GitHub API error: ${error}` }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const commitData = await createFileRes.json();

        // Record version
        await supabase.from("playbook_versions").insert({
          playbook_id: playbookId,
          version_tag: versionTag,
          commit_sha: commitData.commit?.sha,
          published_by: user.id,
          notes: notes || null,
        });

        // Update last synced
        await supabase
          .from("github_connections")
          .update({ last_synced_at: new Date().toISOString() })
          .eq("id", connection.id);

        return new Response(JSON.stringify({ 
          success: true, 
          commit: commitData.commit?.sha,
          versionTag,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "list_playbooks": {
        const { connectionType } = params;

        // Get connection
        const { data: profile } = await supabase
          .from("profiles")
          .select("tenant_id")
          .eq("user_id", user.id)
          .single();

        const { data: connection } = await supabase
          .from("github_connections")
          .select("*")
          .eq("tenant_id", profile?.tenant_id)
          .eq("connection_type", connectionType)
          .single();

        if (!connection) {
          return new Response(JSON.stringify({ error: "GitHub connection not found" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const token = await decryptToken(connection.access_token);

        // List files in playbooks directory
        const res = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/contents/playbooks`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );

        if (!res.ok) {
          if (res.status === 404) {
            return new Response(JSON.stringify({ playbooks: [] }), {
              headers: { ...corsHeaders, "Content-Type": "application/json" },
            });
          }
          const error = await res.text();
          return new Response(JSON.stringify({ error }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const files = await res.json();
        const yamlFiles = files.filter((f: any) => f.name.endsWith(".yaml") || f.name.endsWith(".yml"));

        return new Response(JSON.stringify({ playbooks: yamlFiles }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "restore_playbook": {
        const { connectionType, filePath } = params;

        // Get connection
        const { data: profile } = await supabase
          .from("profiles")
          .select("tenant_id")
          .eq("user_id", user.id)
          .single();

        const { data: connection } = await supabase
          .from("github_connections")
          .select("*")
          .eq("tenant_id", profile?.tenant_id)
          .eq("connection_type", connectionType)
          .single();

        if (!connection) {
          return new Response(JSON.stringify({ error: "GitHub connection not found" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const token = await decryptToken(connection.access_token);

        // Get file content
        const res = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/contents/${filePath}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );

        if (!res.ok) {
          const error = await res.text();
          return new Response(JSON.stringify({ error }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const fileData = await res.json();
        const yamlContent = decodeURIComponent(escape(atob(fileData.content)));
        const { playbook, modules } = parsePlaybookYaml(yamlContent);

        // Create or update playbook
        const { data: newPlaybook, error: createError } = await supabase
          .from("playbooks")
          .upsert({
            id: playbook.id,
            title: playbook.title,
            description: playbook.description,
            category: playbook.category,
            industry: playbook.industry || "general",
            status: playbook.status || "draft",
            estimated_time: playbook.estimated_time,
            is_template: playbook.is_template,
            sort_order: playbook.sort_order,
            updated_at: new Date().toISOString(),
          }, { onConflict: "id" })
          .select()
          .single();

        if (createError) {
          console.error("Error creating playbook:", createError);
          return new Response(JSON.stringify({ error: createError.message }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Delete existing modules and insert new ones
        await supabase.from("playbook_modules").delete().eq("playbook_id", newPlaybook.id);

        if (modules.length > 0) {
          const modulesToInsert = modules.map((m) => ({
            playbook_id: newPlaybook.id,
            module_id: m.module_id,
            module_name: m.module_name,
            category: m.category,
            description: m.description,
            outcome: m.outcome,
            documentation: m.documentation,
            example_output: m.example_output,
            sort_order: m.sort_order || 0,
          }));

          const { error: modError } = await supabase.from("playbook_modules").insert(modulesToInsert);
          if (modError) {
            console.error("Error inserting modules:", modError);
          }
        }

        return new Response(JSON.stringify({ 
          success: true, 
          playbook: newPlaybook,
          modulesCount: modules.length,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      case "publish_assessment": {
        const { versionTag, snapshot, notes } = params;

        // Get user's profile and tenant
        const { data: profile } = await supabase
          .from("profiles")
          .select("tenant_id")
          .eq("user_id", user.id)
          .single();

        if (!profile) {
          return new Response(JSON.stringify({ error: "Profile not found" }), {
            status: 400,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Get tenant assessments GitHub connection
        const { data: connection } = await supabase
          .from("github_connections")
          .select("*")
          .eq("tenant_id", profile.tenant_id)
          .eq("connection_type", "tenant_assessments")
          .single();

        if (!connection) {
          // No GitHub connection configured - return success without commit
          console.log("No GitHub connection for tenant assessments, skipping sync");
          return new Response(JSON.stringify({ 
            success: true, 
            commit: null,
            message: "Version saved locally (no GitHub connection configured)",
          }), {
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const token = await decryptToken(connection.access_token);
        const basePath = `assessments/${profile.tenant_id}`;

        // Generate the main assessment YAML
        const yamlContent = generateAssessmentYaml(snapshot, versionTag, profile.tenant_id, notes);

        // Collect all files to commit
        const filesToCommit: Array<{ path: string; content: string }> = [];
        
        // Main assessment.yml file (always updated, tracks history)
        filesToCommit.push({
          path: `${basePath}/assessment.yml`,
          content: yamlContent,
        });

        // Generate separate MD files for each module with documentation or notes
        for (const mod of snapshot.modules) {
          if (mod.documentation) {
            filesToCommit.push({
              path: `${basePath}/modules/${mod.id}/documentation.md`,
              content: generateModuleDocMd(mod),
            });
          }
          if (mod.notes) {
            filesToCommit.push({
              path: `${basePath}/modules/${mod.id}/notes.md`,
              content: generateModuleNotesMd(mod),
            });
          }
        }

        // Use GitHub's Git Data API to create a single commit with all files
        // Step 1: Get the current commit SHA for the branch
        const refRes = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/git/refs/heads/${connection.default_branch}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
            },
          }
        );

        let parentCommitSha: string | null = null;
        let baseTreeSha: string | null = null;

        if (refRes.ok) {
          const refData = await refRes.json();
          parentCommitSha = refData.object.sha;

          // Get the tree SHA from the parent commit
          const commitRes = await fetch(
            `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/git/commits/${parentCommitSha}`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github.v3+json",
              },
            }
          );
          if (commitRes.ok) {
            const commitData = await commitRes.json();
            baseTreeSha = commitData.tree.sha;
          }
        }

        // Step 2: Create blobs for all files
        const treeItems: Array<{ path: string; mode: string; type: string; sha: string }> = [];

        for (const file of filesToCommit) {
          const blobRes = await fetch(
            `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/git/blobs`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/vnd.github.v3+json",
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                content: file.content,
                encoding: "utf-8",
              }),
            }
          );

          if (!blobRes.ok) {
            const error = await blobRes.text();
            console.error(`Failed to create blob for ${file.path}:`, error);
            continue;
          }

          const blobData = await blobRes.json();
          treeItems.push({
            path: file.path,
            mode: "100644",
            type: "blob",
            sha: blobData.sha,
          });
        }

        // Step 3: Create a new tree
        const treeRes = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/git/trees`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              base_tree: baseTreeSha,
              tree: treeItems,
            }),
          }
        );

        if (!treeRes.ok) {
          const error = await treeRes.text();
          console.error("Failed to create tree:", error);
          return new Response(JSON.stringify({ error: `GitHub tree error: ${error}` }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const treeData = await treeRes.json();

        // Step 4: Create a commit
        const commitMessage = notes
          ? `Assessment ${versionTag}: ${notes}`
          : `Assessment version ${versionTag}`;

        const newCommitRes = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/git/commits`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              message: commitMessage,
              tree: treeData.sha,
              parents: parentCommitSha ? [parentCommitSha] : [],
            }),
          }
        );

        if (!newCommitRes.ok) {
          const error = await newCommitRes.text();
          console.error("Failed to create commit:", error);
          return new Response(JSON.stringify({ error: `GitHub commit error: ${error}` }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        const newCommitData = await newCommitRes.json();

        // Step 5: Update the branch reference
        const updateRefRes = await fetch(
          `https://api.github.com/repos/${connection.repository_owner}/${connection.repository_name}/git/refs/heads/${connection.default_branch}`,
          {
            method: "PATCH",
            headers: {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github.v3+json",
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              sha: newCommitData.sha,
            }),
          }
        );

        if (!updateRefRes.ok) {
          const error = await updateRefRes.text();
          console.error("Failed to update ref:", error);
          return new Response(JSON.stringify({ error: `GitHub ref update error: ${error}` }), {
            status: 500,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          });
        }

        // Update last synced timestamp
        await supabase
          .from("github_connections")
          .update({ last_synced_at: new Date().toISOString() })
          .eq("id", connection.id);

        console.log(`Assessment ${versionTag} published to GitHub: ${newCommitData.sha} with ${filesToCommit.length} files`);

        return new Response(JSON.stringify({
          success: true,
          commit: newCommitData.sha,
          versionTag,
          filesCommitted: filesToCommit.length,
        }), {
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      default:
        return new Response(JSON.stringify({ error: "Unknown action" }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
    }
  } catch (error) {
    console.error("Error in github-sync:", error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
