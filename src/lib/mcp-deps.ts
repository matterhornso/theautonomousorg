/**
 * Real wiring for the MCP server: the DB, the model, the executors.
 * Kept apart from mcp-server.ts so that file stays testable without a DB.
 */

import type { McpDeps } from "./mcp-server";

export async function defaultMcpDeps(): Promise<McpDeps> {
  const [
    db,
    { loadContextPack, runAgentJob, defaultRunDeps },
    runs,
    approvals,
    { hasExecutor, publishApproval },
    { buildLessonsHelper },
    { queryCompanyMemory },
    brief,
  ] = await Promise.all([
    import("./db"),
    import("./run-agent"),
    import("./agent-runs"),
    import("./approvals"),
    import("./publish-approval"),
    import("./lessons"),
    import("./memory"),
    import("./daily-brief"),
  ]);

  const runDeps = await defaultRunDeps();

  return {
    getCompany: (id) => db.getCompany(id),
    listAgents: (companyId) => db.getAgentsByCompany(companyId),
    loadPack: loadContextPack,
    runAgent: (input) => runAgentJob(input, runDeps),
    getRun: runs.getAgentRun,
    listRuns: (companyId, role, limit) =>
      role ? runs.getAgentRunsByRole(companyId, role, limit) : runs.getRecentAgentRuns(companyId, limit),
    createRun: runs.createAgentRun,
    completeRun: runs.completeAgentRun,
    listApprovals: approvals.listApprovals,
    getApproval: approvals.getApproval,
    decideApproval: approvals.decideApproval,
    hasExecutor,
    publishApproval: async (a) => {
      const out = await publishApproval(a);
      return out ? { status: out.status, message: out.message } : null;
    },
    createApprovals: approvals.createApprovals,
    writeLesson: (companyId, record) => buildLessonsHelper({ firmId: companyId, agentId: record.agentId }).write(record),
    setMemory: db.setMemory,
    searchMemory: queryCompanyMemory,
    getLatestBrief: brief.getLatestBrief,
    getBriefForDate: brief.getBriefForDate,
    generateDailyBrief: brief.generateDailyBrief,
    deliverBriefTelegram: brief.deliverBriefTelegram,
  };
}
