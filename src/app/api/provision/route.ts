import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { createCompany, createAgent, createTask } from "@/lib/db";
import { buildSystemPrompt } from "@/lib/prompts";
import { agentRoles } from "@/app/data";
import { findStandardAgent } from "@/lib/standard-agents";
import { getTaskTemplatesForRole } from "@/lib/task-templates";
import type { Analysis } from "@/lib/types";
import { sanitizeInput } from "@/lib/validation";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { analysis, selectedRoles } = (await request.json()) as {
      analysis: Analysis;
      selectedRoles: string[];
    };

    if (!analysis?.company?.name || !selectedRoles?.length) {
      return NextResponse.json(
        { error: "Missing analysis or selected roles" },
        { status: 400 }
      );
    }

    // Sanitize company name
    analysis.company.name = sanitizeInput(analysis.company.name);

    // Create company record linked to authenticated user
    const company = await createCompany({
      name: analysis.company.name,
      url: analysis.company.description || "",
      user_id: userId,
      industry: analysis.company.industry,
      description: analysis.company.description,
      stage: analysis.company.stage,
      analysis_json: JSON.stringify(analysis),
    });

    // Create agents for each selected role
    const agents: { id: string; role: string; status: string; skills_json: string | null; connectors_json: string | null }[] = [];
    for (const role of selectedRoles) {
      // Standard D2C agents carry their own skills (what they own) and
      // connectors; the legacy role library is the fallback for custom roles.
      const spec = findStandardAgent(role);
      const roleData = spec
        ? { skills: spec.owns, connectors: spec.connectors }
        : agentRoles.find((r) => r.title === role);

      // Build a preliminary roster (will be updated as agents are created)
      const roster = agents.map((a) => ({ role: a.role, id: a.id }));
      // Add future agents too so everyone knows about the full team
      const fullRoster = selectedRoles.map((r) => ({
        role: r,
        id: agents.find((a) => a.role === r)?.id || "pending",
      }));

      const systemPrompt = await buildSystemPrompt(role, analysis, fullRoster);

      const agent = await createAgent({
        company_id: company.id,
        role,
        system_prompt: systemPrompt,
        company_context: JSON.stringify(analysis.company),
        skills_json: JSON.stringify(roleData?.skills || []),
        connectors_json: JSON.stringify(roleData?.connectors || []),
      });

      agents.push(agent);

      // Enqueue proactive tasks for this agent
      const taskTemplates = getTaskTemplatesForRole(role, analysis);
      for (const template of taskTemplates) {
        await createTask({
          agent_id: agent.id,
          type: template.type,
          title: template.title,
          input_json: template.prompt,
        });
      }
    }

    // Trigger task processing (fire-and-forget)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    fetch(`${baseUrl}/api/tasks/process`, { method: "POST" }).catch(() => {});

    return NextResponse.json({
      companyId: company.id,
      agents: agents.map((a) => ({
        id: a.id,
        role: a.role,
        status: a.status,
        skills: JSON.parse(a.skills_json || "[]"),
        connectors: JSON.parse(a.connectors_json || "[]"),
      })),
    });
  } catch (error) {
    console.error("Provision error:", error);
    return NextResponse.json(
      { error: "Failed to provision agents" },
      { status: 500 }
    );
  }
}
