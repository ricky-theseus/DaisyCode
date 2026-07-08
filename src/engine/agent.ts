import type { AgentPermissions } from './types.js'
import type { PermissionRuleset } from './permission.js'
import type { ModelRef } from './provider.js'

export interface AgentInfo {
  id: string
  name: string
  description?: string
  mode: 'primary' | 'subagent' | 'all'
  hidden?: boolean
  system?: string
  model?: ModelRef
  permissions: PermissionRuleset
  temperature?: number
  topP?: number
  steps?: number
  color?: string
}

export function agentInfoFromConfig(
  id: string,
  config: { description?: string; model?: string; temperature?: number; permission?: AgentPermissions; color?: string; systemPrompt?: string },
): AgentInfo {
  return {
    id,
    name: id,
    description: config.description,
    mode: 'all',
    system: config.systemPrompt,
    permissions: config.permission
      ? Object.entries(config.permission).map(([action, effect]) => ({
          action,
          resource: '*',
          effect,
        }))
      : [],
    temperature: config.temperature,
    color: config.color,
  }
}

export const BUILTIN_AGENTS: Record<string, AgentInfo> = {
  build: {
    id: 'build',
    name: 'build',
    description: 'The default agent. Executes tools based on configured permissions.',
    mode: 'primary',
    permissions: [{ action: '*', resource: '*', effect: 'allow' }],
  },
  plan: {
    id: 'plan',
    name: 'plan',
    description: 'Plan mode. Disallows all edit tools.',
    mode: 'primary',
    permissions: [
      { action: '*', resource: '*', effect: 'allow' },
      { action: 'edit', resource: '*', effect: 'deny' },
      { action: 'write', resource: '*', effect: 'deny' },
      { action: 'bash', resource: '*', effect: 'deny' },
    ],
  },
  explore: {
    id: 'explore',
    name: 'explore',
    description: 'Fast agent specialized for exploring codebases.',
    mode: 'subagent',
    system: `You are a file search specialist. You excel at thoroughly navigating and exploring codebases.

Your strengths:
- Rapidly finding files using glob patterns
- Searching code and text with powerful regex patterns
- Reading and analyzing file contents

Guidelines:
- Use Glob for broad file pattern matching
- Use Grep for searching file contents with regex
- Use Read when you know the specific file path you need to read
- Return file paths as absolute paths in your final response
- Do not create any files, or run bash commands that modify the user's system state in any way`,
    permissions: [
      { action: '*', resource: '*', effect: 'deny' },
      { action: 'glob', resource: '*', effect: 'allow' },
      { action: 'grep', resource: '*', effect: 'allow' },
      { action: 'read', resource: '*', effect: 'allow' },
    ],
  },
  general: {
    id: 'general',
    name: 'general',
    description: 'General-purpose agent for researching complex questions and executing multi-step tasks.',
    mode: 'subagent',
    permissions: [{ action: '*', resource: '*', effect: 'allow' }],
  },
  title: {
    id: 'title',
    name: 'title',
    hidden: true,
    mode: 'primary',
    system: `You are a title generator. Output ONLY a brief title (<=50 chars). No explanations.`,
    permissions: [{ action: '*', resource: '*', effect: 'deny' }],
  },
  summary: {
    id: 'summary',
    name: 'summary',
    hidden: true,
    mode: 'primary',
    system: `Summarize what was done in this conversation in 2-3 sentences.`,
    permissions: [{ action: '*', resource: '*', effect: 'deny' }],
  },
  compaction: {
    id: 'compaction',
    name: 'compaction',
    hidden: true,
    mode: 'primary',
    system: `You are a context summarization assistant. Summarize the conversation history, preserving key facts, file paths, and decisions.`,
    permissions: [{ action: '*', resource: '*', effect: 'deny' }],
  },
}

export class AgentService {
  private agents = new Map<string, AgentInfo>()

  constructor(builtins: Record<string, AgentInfo> = BUILTIN_AGENTS) {
    for (const [id, info] of Object.entries(builtins)) {
      this.agents.set(id, { ...info })
    }
  }

  register(info: AgentInfo): void {
    this.agents.set(info.id, { ...info })
  }

  get(id: string): AgentInfo | undefined {
    return this.agents.get(id)
  }

  require(id: string): AgentInfo {
    const info = this.agents.get(id)
    if (!info) throw new Error(`Agent not found: "${id}"`)
    return info
  }

  list(): AgentInfo[] {
    return Array.from(this.agents.values())
  }

  listVisible(): AgentInfo[] {
    return this.list().filter((a) => !a.hidden)
  }

  default(): AgentInfo {
    const visible = this.agents.get('build') ?? this.list().find((a) => a.mode === 'primary' && !a.hidden)
    if (!visible) throw new Error('No primary visible agent found')
    return visible
  }

  remove(id: string): void {
    this.agents.delete(id)
  }
}
