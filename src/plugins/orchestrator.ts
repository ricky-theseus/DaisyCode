import type { Plugin } from '../engine/plugin.js'
import type { ToolRegistry } from '../engine/tool.js'
import type { PermissionSystem } from '../engine/permission.js'
import type { ModelAdapter } from '../model-adapter.js'
import { Orchestrator } from '../orchestrator.js'

export function createOrchestratorPlugin(
  registry: ToolRegistry,
  model: ModelAdapter,
  permissions: PermissionSystem,
): Plugin {
  const orchestrator = new Orchestrator(model, registry as any, permissions as any)

  return {
    id: 'orchestrator',
    name: 'Sub-Agent Orchestration',
    description: 'Delegate tasks to sub-agents with depth limits and file locking',

    setup(api: Parameters<Plugin['setup']>[0]) {
      api.registerTool({
        name: 'task',
        description: 'Launch a new agent to handle complex, multistep tasks autonomously.',
        inputSchema: {
          type: 'object',
          properties: {
            description: { type: 'string', description: 'A short description of the task' },
            prompt: { type: 'string', description: 'The task for the agent to perform' },
            subagent_type: { type: 'string', description: 'The type of agent to use' },
          },
          required: ['description', 'prompt', 'subagent_type'],
        },
        async execute(args: Record<string, unknown>) {
          const agentType = (args.subagent_type as string) || 'general'
          const session = (orchestrator as any).createSubagent(
            { name: agentType },
            '',
            undefined,
          )
          const result = await orchestrator.runSubagent(
            session.session,
            args.prompt as string,
            session.permissions,
            undefined,
            false,
          )
          return {
            success: result.success,
            output: result.output,
            error: result.error,
          }
        },
      })
    },
  }
}
