import type { PermissionLevel, AgentPermissions } from './types.js'

export interface PermissionRule {
  action: string
  resource: string
  effect: PermissionLevel
}

export type PermissionRuleset = PermissionRule[]

const LEVEL_ORDER: Record<PermissionLevel, number> = {
  allow: 0,
  ask: 1,
  restricted: 2,
  deny: 3,
}

function stricter(a: PermissionLevel, b: PermissionLevel): PermissionLevel {
  return LEVEL_ORDER[a] >= LEVEL_ORDER[b] ? a : b
}

export function mergeRulesets(...rulesets: PermissionRuleset[]): PermissionRuleset {
  const merged = new Map<string, PermissionRule>()
  for (const ruleset of rulesets) {
    for (const rule of ruleset) {
      const key = `${rule.action}:${rule.resource}`
      const existing = merged.get(key)
      if (!existing || LEVEL_ORDER[rule.effect] > LEVEL_ORDER[existing.effect]) {
        merged.set(key, rule)
      }
    }
  }
  return Array.from(merged.values())
}

export function mergePermissions(
  parent: AgentPermissions,
  child?: AgentPermissions,
): AgentPermissions {
  if (!child) return { ...parent }
  const merged: AgentPermissions = { ...parent }
  for (const [key, value] of Object.entries(child)) {
    if (key in merged) {
      merged[key] = stricter(merged[key], value)
    } else {
      merged[key] = value
    }
  }
  return merged
}

function wildcardMatch(pattern: string, value: string): boolean {
  if (pattern === '*') return true
  const regex = new RegExp(
    '^' +
      pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') +
      '$',
  )
  return regex.test(value)
}

export interface PermissionCheck {
  allowed: boolean
  level: PermissionLevel
  reason?: string
}

export class PermissionSystem {
  constructor(private rules: PermissionRuleset = []) {}

  setRules(rules: PermissionRuleset): void {
    this.rules = rules
  }

  check(
    tool: string,
    args: Record<string, unknown>,
    context: { permissions: AgentPermissions },
  ): PermissionCheck {
    const level = context.permissions[tool] ?? context.permissions['*'] ?? 'ask'

    switch (level) {
      case 'allow':
        return { allowed: true, level: 'allow' }
      case 'deny':
        return { allowed: false, level: 'deny', reason: `Tool "${tool}" is denied` }
      case 'restricted':
        return { allowed: false, level: 'restricted', reason: `Tool "${tool}" is restricted` }
      case 'ask':
      default:
        return { allowed: false, level: 'ask', reason: `Tool "${tool}" requires confirmation` }
    }
  }

  checkRule(action: string, resource: string): { effect: PermissionLevel; matchedRule?: PermissionRule } {
    for (let i = this.rules.length - 1; i >= 0; i--) {
      const rule = this.rules[i]
      if (wildcardMatch(rule.action, action) && wildcardMatch(rule.resource, resource)) {
        return { effect: rule.effect, matchedRule: rule }
      }
    }
    return { effect: 'ask' }
  }
}
