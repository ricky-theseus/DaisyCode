export interface SkillSource {
  type: 'directory' | 'url' | 'embedded'
  path?: string
  url?: string
  skill?: SkillInfo
}

export interface SkillInfo {
  name: string
  description?: string
  location: string
  content: string
  triggers?: string[]
}

export function resolveSkillPrompt(
  skills: SkillInfo[],
  verbose = true,
): string {
  const described = skills.filter((s) => s.description !== undefined)
  if (described.length === 0) {
    return 'No skills are currently available.'
  }
  if (verbose) {
    return [
      'Skills provide specialized instructions and workflows for specific tasks.',
      'Use the skill tool to load a skill when a task matches its description.',
      '<available_skills>',
      ...described.flatMap((skill) => [
        '  <skill>',
        `    <name>${skill.name}</name>`,
        `    <description>${skill.description}</description>`,
        `    <location>${skill.location}</location>`,
        '  </skill>',
      ]),
      '</available_skills>',
    ].join('\n')
  }
  return [
    '## Available Skills',
    ...described.map((skill) => `- **${skill.name}**: ${skill.description}`),
  ].join('\n')
}

export function buildSkillContent(
  skill: SkillInfo,
  files: string[],
): string {
  return [
    `<skill_content name="${skill.name}">`,
    `# Skill: ${skill.name}`,
    '',
    skill.content.trim(),
    '',
    ...(files.length > 0
      ? ['<skill_files>', ...files.map((f) => `<file>${f}</file>`), '</skill_files>']
      : []),
    '</skill_content>',
  ].join('\n')
}

export class SkillService {
  private skills = new Map<string, SkillInfo>()
  private sources: SkillSource[] = []

  addSource(source: SkillSource): void {
    this.sources.push(source)
    if (source.type === 'embedded' && source.skill) {
      this.skills.set(source.skill.name, source.skill)
    }
  }

  register(skill: SkillInfo): void {
    this.skills.set(skill.name, skill)
  }

  get(name: string): SkillInfo | undefined {
    return this.skills.get(name)
  }

  list(): SkillInfo[] {
    return Array.from(this.skills.values()).sort((a, b) => a.name.localeCompare(b.name))
  }

  remove(name: string): void {
    this.skills.delete(name)
  }

  clear(): void {
    this.skills.clear()
  }
}
