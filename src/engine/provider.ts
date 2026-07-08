import type { Message, ToolDef, ChatRequest, ChatResponse, ChatChunk } from './types.js'

export interface ModelAdapter {
  chat(req: ChatRequest): Promise<ChatResponse>
  stream?(req: ChatRequest): AsyncIterable<ChatChunk>
}

export interface ProviderFactory {
  create(options: Record<string, unknown>): ModelAdapter
}

export interface ProviderInfo {
  id: string
  name: string
  models: ModelInfo[]
  defaultModel: string
}

export interface ModelInfo {
  id: string
  name: string
  maxTokens: number
  supportsVision?: boolean
}

export interface ModelRef {
  providerID: string
  modelID: string
}

export interface TokenUsage {
  input: number
  output: number
  total: number
  reasoning?: number
  cache?: { read: number; write: number }
}

export class ProviderRegistry {
  private providers = new Map<string, ProviderFactory>()

  register(id: string, factory: ProviderFactory): void {
    this.providers.set(id, factory)
  }

  get(id: string): ProviderFactory | undefined {
    return this.providers.get(id)
  }

  list(): string[] {
    return Array.from(this.providers.keys())
  }

  remove(id: string): void {
    this.providers.delete(id)
  }
}
