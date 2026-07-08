import type { Plugin } from '../../engine/plugin.js'
import { readTool } from '../../tools/read.js'
import { editTool, writeTool } from '../../tools/edit.js'
import { globTool } from '../../tools/glob.js'
import { grepTool } from '../../tools/grep.js'
import { bashTool } from '../../tools/bash.js'

export const BuiltinToolsPlugin: Plugin = {
  id: 'builtin-tools',
  name: 'Built-in Tools',
  description: 'Core file system and shell tools: read, edit, write, glob, grep, bash',

  setup(api: Parameters<Plugin['setup']>[0]) {
    api.registerTool(readTool)
    api.registerTool(editTool)
    api.registerTool(writeTool)
    api.registerTool(globTool)
    api.registerTool(grepTool)
    api.registerTool(bashTool)
  },
}
