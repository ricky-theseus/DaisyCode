import type { Message } from './types.js'
import type { ModelRef } from './provider.js'

export interface Session {
  id: string
  agent: string
  title: string
  model: ModelRef
  messages: Message[]
  metadata: Record<string, unknown>
  cost: number
  tokens: TokenCount
  time: SessionTime
}

export interface TokenCount {
  input: number
  output: number
  reasoning: number
}

export interface SessionTime {
  created: number
  updated: number
}

export function createSession(
  id: string,
  agent: string,
  model: ModelRef,
  title?: string,
): Session {
  const now = Date.now()
  return {
    id,
    agent,
    title: title ?? `New session - ${new Date(now).toISOString()}`,
    model,
    messages: [],
    metadata: {},
    cost: 0,
    tokens: { input: 0, output: 0, reasoning: 0 },
    time: { created: now, updated: now },
  }
}

export function addMessage(session: Session, msg: Message): void {
  session.messages.push(msg)
  session.time.updated = Date.now()
}

export function updateMessage(session: Session, msg: Message): void {
  const idx = session.messages.findIndex((m) => {
    // match by role + tool_call_id for tool messages, just role for others
    if (msg.role === 'tool' && m.role === 'tool') {
      return m.tool_call_id === msg.tool_call_id
    }
    return false
  })
  if (idx >= 0) {
    session.messages[idx] = msg
  } else {
    session.messages.push(msg)
  }
  session.time.updated = Date.now()
}

export function updateTokens(
  session: Session,
  input: number,
  output: number,
  reasoning = 0,
  cost = 0,
): void {
  session.tokens.input += input
  session.tokens.output += output
  session.tokens.reasoning += reasoning
  session.cost += cost
  session.time.updated = Date.now()
}

export const SessionManager = {
  create: createSession,
  addMessage,
  updateMessage,
  updateTokens,
}
