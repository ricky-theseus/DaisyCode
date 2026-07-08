import type { Plugin } from '../engine/plugin.js'
import type { ToolRegistry } from '../engine/tool.js'
import { MCPManager } from '../mcp/manager.js'

export function createMCPPlugin(toolRegistry: ToolRegistry): Plugin {
  const manager = new MCPManager(toolRegistry as any)

  return {
    id: 'mcp',
    name: 'MCP Protocol',
    description: 'Model Context Protocol — external tool servers',

    async setup(api: Parameters<Plugin['setup']>[0]) {
      api.registerService('mcpManager', manager)

      api.on('system:shutdown', async () => {
        await manager.close()
      })
    },
  }
}
