import type { Plugin } from '../../engine/plugin.js'

export const BuiltinProvidersPlugin: Plugin = {
  id: 'builtin-providers',
  name: 'Built-in LLM Providers',
  description: 'OpenAI-compatible and Anthropic providers',

  setup(api: Parameters<Plugin['setup']>[0]) {
    api.on('system:boot', async () => {
      const { OpenAICompatibleAdapter, AnthropicAdapter } = await import('../../model-adapter.js')

      api.registerProvider('deepseek', {
        create: (opts: Record<string, unknown>) =>
          new (OpenAICompatibleAdapter as any)({
            apiKey: opts.apiKey,
            baseURL: 'https://api.deepseek.com/v1',
          }),
      })
      api.registerProvider('openai', {
        create: (opts: Record<string, unknown>) =>
          new (OpenAICompatibleAdapter as any)({
            apiKey: opts.apiKey,
            baseURL: 'https://api.openai.com/v1',
          }),
      })
    })
  },
}
