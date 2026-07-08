import type { Plugin } from '../engine/plugin.js'

export function createMemoryPlugin(): Plugin {
  return {
    id: 'memory',
    name: 'Cross-Session Memory',
    description: 'Persistent user and project memory across sessions',

    setup(api: Parameters<Plugin['setup']>[0]) {
      api.on('system:prompt', async (data: Record<string, unknown>) => {
        const prompt = (data.prompt as unknown as string[]) || []
        prompt.push('[Memory plugin placeholder — will integrate with memory/ module]')
      })
    },
  }
}
