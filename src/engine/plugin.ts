import type { Tool } from './tool.js'
import type { ProviderFactory } from './provider.js'
import type { AgentInfo } from './agent.js'

export interface PluginAPI {
  registerTool(tool: Tool): void
  unregisterTool(name: string): void
  registerProvider(id: string, factory: ProviderFactory): void
  registerAgent(agent: AgentInfo): void
  registerService<T>(name: string, service: T): void
  on(event: string, handler: HookHandler): void
  trigger(event: string, data: Record<string, unknown>): Promise<Record<string, unknown>>
  getService<T>(name: string): T | undefined
}

export type HookHandler = (data: Record<string, unknown>) => void | Promise<void>

export interface Plugin {
  id: string
  name: string
  description: string
  setup(api: PluginAPI): void | Promise<void>
}

type HookEntry = {
  pluginId: string
  handler: HookHandler
}

export class PluginEngine {
  private plugins = new Map<string, Plugin>()
  private hooks = new Map<string, HookEntry[]>()
  private services = new Map<string, unknown>()
  private isSetup = new Set<string>()

  constructor() {}

  registerService<T>(name: string, service: T): void {
    this.services.set(name, service)
  }

  async load(plugin: Plugin): Promise<void> {
    if (this.plugins.has(plugin.id)) {
      throw new Error(`Plugin "${plugin.id}" is already loaded`)
    }
    this.plugins.set(plugin.id, plugin)

    const api: PluginAPI = {
      registerTool: (tool) => {
        const registry = this.services.get('toolRegistry') as { register(tool: Tool): void } | undefined
        registry?.register(tool)
      },
      unregisterTool: (name) => {
        const registry = this.services.get('toolRegistry') as { remove(name: string): void } | undefined
        registry?.remove(name)
      },
      registerProvider: (id, factory) => {
        const registry = this.services.get('providerRegistry')
        if (registry && typeof (registry as Record<string, unknown>).register === 'function') {
          ;(registry as { register(id: string, factory: ProviderFactory): void }).register(id, factory)
        }
      },
      registerAgent: (agent) => {
        const service = this.services.get('agentService') as { register(agent: AgentInfo): void } | undefined
        service?.register(agent)
      },
      on: (event, handler) => {
        const entries = this.hooks.get(event) ?? []
        entries.push({ pluginId: plugin.id, handler })
        this.hooks.set(event, entries)
      },
      trigger: async (event, data) => {
        return this.trigger(event, data)
      },
      getService: <T>(name: string): T | undefined => {
        return this.services.get(name) as T | undefined
      },
      registerService: (name, service) => {
        this.services.set(name, service)
      },
    }

    await plugin.setup(api)
    this.isSetup.add(plugin.id)
  }

  async unload(id: string): Promise<void> {
    this.plugins.delete(id)
    this.isSetup.delete(id)
    for (const [event, entries] of this.hooks) {
      this.hooks.set(
        event,
        entries.filter((e) => e.pluginId !== id),
      )
    }
  }

  async trigger(event: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const entries = this.hooks.get(event) ?? []
    for (const entry of entries) {
      await entry.handler(data)
    }
    return data
  }

  listPlugins(): string[] {
    return Array.from(this.plugins.keys())
  }
}
