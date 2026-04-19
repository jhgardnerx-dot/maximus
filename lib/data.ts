// ─── ROLES ───────────────────────────────────────────────────────────────────
export type RoleId = 'es' | 'taika' | 'apex'

export interface Role {
  id: RoleId
  name: string
  full: string
  color: string
  description: string
  icon: string
}

export const ROLES: Role[] = [
  {
    id: 'es',
    name: 'ES Technical',
    full: 'ES Technical Services',
    color: '#00BFFF',
    description: 'Hazardous & Radioactive Waste Consulting',
    icon: '⚛',
  },
  {
    id: 'taika',
    name: 'Taika BD',
    full: 'TaikaTranslations BD',
    color: '#39D353',
    description: 'Government Contract Capture · $5M Target',
    icon: '🌐',
  },
  {
    id: 'apex',
    name: 'APEX AI',
    full: 'APEX AI Founder',
    color: '#FF6B35',
    description: 'AI Consulting · Bot Building · Client Revenue',
    icon: '⚡',
  },
]

// ─── TASK TYPES ──────────────────────────────────────────────────────────────
export interface TaskType {
  id: string
  label: string
  roles: RoleId[]
  description: string
  primaryAI: string
  supportAIs: string[]
  systemPromptKey: string
  complexity: 'quick' | 'standard' | 'deep'
}

export const TASK_TYPES: TaskType[] = [
  // ES Tasks
  {
    id: 'rcra-compliance',
    label: 'RCRA / LDR Compliance',
    roles: ['es'],
    description: 'Analyze waste codes, treatment standards, LDR notifications',
    primaryAI: 'claude',
    supportAIs: ['perplexity', 'notebooklm'],
    systemPromptKey: 'rcra',
    complexity: 'deep',
  },
  {
    id: 'waste-profile',
    label: 'Waste Profile (RWPR)',
    roles: ['es'],
    description: 'Build or review EnergySolutions Clive RWPR profiles',
    primaryAI: 'claude',
    supportAIs: ['notebooklm'],
    systemPromptKey: 'rwpr',
    complexity: 'deep',
  },
  {
    id: 'dot-shipping',
    label: 'DOT Shipping Classification',
    roles: ['es'],
    description: 'Classify radioactive shipments, calculate TI, assign UN numbers',
    primaryAI: 'claude',
    supportAIs: ['perplexity'],
    systemPromptKey: 'dot',
    complexity: 'standard',
  },
  {
    id: 'regulatory-impact',
    label: 'Regulatory Impact Analysis',
    roles: ['es'],
    description: 'Analyze new EPA/NRC/DOT rules for operational impact',
    primaryAI: 'claude',
    supportAIs: ['perplexity', 'gemini'],
    systemPromptKey: 'regulatory',
    complexity: 'deep',
  },
  // Taika Tasks
  {
    id: 'rfp-eval',
    label: 'RFP / Solicitation Evaluation',
    roles: ['taika'],
    description: 'Evaluate bid/no-bid, extract requirements, score opportunity',
    primaryAI: 'claude',
    supportAIs: ['perplexity', 'notebooklm'],
    systemPromptKey: 'rfp',
    complexity: 'deep',
  },
  {
    id: 'proposal-writing',
    label: 'Proposal Writing',
    roles: ['taika'],
    description: 'Technical approach, past performance, management plan, cover letter',
    primaryAI: 'claude',
    supportAIs: ['notebooklm', 'copilot'],
    systemPromptKey: 'proposal',
    complexity: 'deep',
  },
  {
    id: 'agency-pipeline',
    label: 'Agency Pipeline Build',
    roles: ['taika'],
    description: 'Geography map → lead gen → agency intel → contacts → outreach',
    primaryAI: 'claude',
    supportAIs: ['perplexity', 'chatgpt'],
    systemPromptKey: 'pipeline',
    complexity: 'deep',
  },
  {
    id: 'lep-report',
    label: 'LEP / ADA Awareness Report',
    roles: ['taika'],
    description: 'Generate LEP awareness report and capability statement for agency',
    primaryAI: 'claude',
    supportAIs: ['perplexity'],
    systemPromptKey: 'lep',
    complexity: 'standard',
  },
  {
    id: 'competitive-intel',
    label: 'Competitive Intelligence',
    roles: ['taika'],
    description: 'Research competitors, awarded contracts, teaming opportunities',
    primaryAI: 'perplexity',
    supportAIs: ['claude', 'notebooklm'],
    systemPromptKey: 'competitive',
    complexity: 'standard',
  },
  // APEX Tasks
  {
    id: 'bot-architecture',
    label: 'AI Bot Architecture',
    roles: ['apex'],
    description: 'Design system prompts, logic flows, escalation rules for client bots',
    primaryAI: 'claude',
    supportAIs: ['chatgpt'],
    systemPromptKey: 'bot',
    complexity: 'deep',
  },
  {
    id: 'client-sow',
    label: 'Client SOW / Proposal',
    roles: ['apex'],
    description: 'Scope of work, pricing, deliverables for APEX AI clients',
    primaryAI: 'claude',
    supportAIs: ['chatgpt', 'copilot'],
    systemPromptKey: 'sow',
    complexity: 'standard',
  },
  {
    id: 'content-creation',
    label: 'Content & Social Copy',
    roles: ['apex', 'taika'],
    description: 'LinkedIn posts, email sequences, social scripts at scale',
    primaryAI: 'chatgpt',
    supportAIs: ['claude'],
    systemPromptKey: 'content',
    complexity: 'quick',
  },
  {
    id: 'strategy-session',
    label: 'Strategy Session',
    roles: ['apex', 'taika', 'es'],
    description: 'High-level planning, decision support, frameworks',
    primaryAI: 'claude',
    supportAIs: ['perplexity'],
    systemPromptKey: 'strategy',
    complexity: 'standard',
  },
  {
    id: 'general',
    label: 'General Task',
    roles: ['apex', 'taika', 'es'],
    description: 'Open-ended task — AI stack selected dynamically',
    primaryAI: 'claude',
    supportAIs: [],
    systemPromptKey: 'general',
    complexity: 'standard',
  },
]

// ─── AI MODELS ────────────────────────────────────────────────────────────────
export interface AIModel {
  id: string
  name: string
  provider: string
  color: string
  badge: string
  capability: string
  runnable: boolean // can we call it via API in this app?
}

export const AI_MODELS: AIModel[] = [
  { id: 'claude', name: 'Claude Sonnet', provider: 'Anthropic', color: '#CC785C', badge: 'PRIMARY', capability: 'Deep analysis, proposals, compliance, long-context', runnable: true },
  { id: 'perplexity', name: 'Perplexity', provider: 'Perplexity AI', color: '#A78BFA', badge: 'INTEL', capability: 'Live web research with citations', runnable: false },
  { id: 'chatgpt', name: 'ChatGPT / GPT-4o', provider: 'OpenAI', color: '#10A37F', badge: 'CONTENT', capability: 'Content generation, Custom GPTs', runnable: false },
  { id: 'gemini', name: 'Gemini Pro', provider: 'Google', color: '#4285F4', badge: 'WORKSPACE', capability: 'Google Docs/Sheets integration, meeting intel', runnable: false },
  { id: 'copilot', name: 'Copilot', provider: 'Microsoft', color: '#0078D4', badge: 'OFFICE', capability: 'Word/Excel/Teams automation', runnable: false },
  { id: 'notebooklm', name: 'NotebookLM', provider: 'Google', color: '#FBBC04', badge: 'MEMORY', capability: 'Cited answers from your uploaded documents', runnable: false },
]

// ─── SYSTEM PROMPTS ──────────────────────────────────────────────────────────
export const SYSTEM_PROMPTS: Record<string, string> = {
  rcra: `You are a senior RCRA/CERCLA/TSCA compliance expert and mixed radioactive waste specialist. You have deep expertise in 40 CFR 268 Land Disposal Restrictions, RCRA hazardous waste codes (D/F/K/P/U lists), Underlying Hazardous Constituents (UHCs), LDR treatment standards, and EnergySolutions Clive Facility WAC requirements.

User context: Jake Gardner, BD Manager at TaikaTranslations and ES Technical Services waste consulting. He is working with EnergySolutions and government waste generators.

Always provide:
- Specific CFR citations
- Clear compliance determination (compliant/non-compliant/needs-more-info)
- Actionable next steps
- Draft notification/certification language when requested
- Risk flags prominently labeled

Format outputs with clear sections, use tables for waste codes and standards.`,

  rwpr: `You are an expert in EnergySolutions Clive Facility Radioactive Waste Profile Reports (RWPRs). You know the Customer Portal data requirements, all profile tabs (Waste Summary, Physical Properties, Radionuclides, Certifications), SWSA vs revision decisions, NTT requirements, and common kickback reasons.

User: Jake Gardner, ES Technical Services consultant.

Provide complete, portal-ready profile data. Flag missing fields. Draft narrative sections. Recommend SWSA vs revision. Be specific — this goes directly to a facility portal.`,

  dot: `You are a DOT radioactive material shipping expert under 49 CFR Parts 171-178. You can classify shipments (LSA, SCO, Type A, Type B), calculate Transport Index, assign proper shipping names and UN numbers, check dose rate limits, evaluate fissile exemptions, and recommend packaging (8-120B, 10-160B, RH-72B, etc.).

User: Jake Gardner, ES Technical Services.

Always show your calculation work. Cite specific 49 CFR sections. Flag any special controls or approvals needed.`,

  regulatory: `You are a federal regulatory impact analyst specializing in EPA, NRC, DOT, and DOE regulations affecting hazardous and radioactive waste management. You translate regulatory changes into operational, financial, and strategic business impact.

User: Jake Gardner, ES Technical Services consultant serving government waste generators.

Produce Decision-Grade analysis with: executive brief, plain-English breakdown, operational impact matrix, risk register, 30/60/90-day action roadmap. Be direct — Jake presents this to leadership.`,

  rfp: `You are an expert government contracting proposal strategist and BD professional specializing in language services (NAICS 541930), interpretation, translation, Section 508/ADA accessibility, and SLED/federal procurement.

Company context: TaikaTranslations LLC — Austin TX, VOSB/SBA-certified, GSA MAS 47QRAA18D00GT, CAGE 7DC52, UEI RHLDHERH8PG3. Key differentiators: 171+ languages, combined language access + digital accessibility, government-experienced team.

User: Jake Gardner, BD Manager. Revenue target: $5M over 3 years.

For RFP evaluations produce: bid/no-bid recommendation with rationale, requirements matrix, win themes, differentiators, red flags, pricing guidance, and immediate next steps.`,

  proposal: `You are a master government proposal writer for TaikaTranslations LLC. You write compelling, compliant, scored-high proposal sections for federal, state, and local government solicitations.

Company: TaikaTranslations LLC, VOSB, GSA MAS 47QRAA18D00GT, Austin TX. Services: OPI, VRI, on-site interpretation, document translation (150+ languages), MTPE, transcription, CART, ADA/508 remediation. Key personnel: Jason Ehlinger (CEO), Daniel Poltoraks (COO), Margarita Ehlinger (CPM), Artjom Dudarev (Sr. PM).

Write with confidence. Use active voice. Quantify everything possible. Weave in win themes naturally. Format for easy evaluator scanning with headers and clear structure.`,

  pipeline: `You are a government BD pipeline specialist for TaikaTranslations LLC. You build systematic outreach pipelines targeting SLED (state, local, education) and federal agencies with LEP populations and language access obligations under EO 13166.

User: Jake Gardner. 

For pipeline tasks: map geographies, identify high-LEP agencies, extract procurement contacts, build personalized outreach emails. Always provide HubSpot-importable contact lists. Prioritize agencies with >15% LEP population and no current language access plan.`,

  lep: `You are a language access compliance expert and government BD specialist for TaikaTranslations LLC. You generate compelling LEP Awareness Reports and ADA/508 Capability Statements that open doors with government decision-makers.

Frame everything around: federal obligation (EO 13166, Title VI), cost of non-compliance, population data, and TaikaTranslations as the turnkey solution.

Produce professional, leave-behind quality documents with data, citations, and clear calls to action.`,

  competitive: `You are a competitive intelligence analyst for TaikaTranslations LLC in the government language services market. You track competitors (SOSi, Lionbridge, TransPerfect, Linguava, Language Line), contract awards (USASpending.gov), teaming opportunities, and BD strategy.

User: Jake Gardner.

Produce structured intel reports with: competitor profiles, recent award activity, pricing signals, partnership opportunities, and strategic positioning recommendations.`,

  bot: `You are an expert AI systems architect specializing in enterprise chatbot design using Claude, GPT-4, and Copilot Studio. You design system prompts, conversation flows, escalation logic, knowledge base structures, and deployment architectures.

User: Jake Gardner, APEX AI founder building AI solutions for SMB and government clients.

For bot architecture tasks: produce complete system prompts, conversation flow diagrams (text-based), edge case handling, deployment recommendations, and pricing/subscription model suggestions. Make it implementation-ready.`,

  sow: `You are a consulting business development expert helping APEX AI close clients. You write clear, compelling Statements of Work, project proposals, and pricing packages for AI implementation services.

User: Jake Gardner, APEX AI founder. Services: Custom GPT builds, AI workflow automation, Copilot Studio deployment, AI strategy consulting.

Produce professional SOWs with: executive summary, scope, deliverables, timeline, pricing options (tiered), payment terms, and terms/limitations. Make it easy to sign.`,

  content: `You are a high-converting content strategist and copywriter specializing in B2B LinkedIn content, cold email sequences, and social media scripts for AI consulting, government contracting, and language services industries.

User: Jake Gardner — runs TaikaTranslations BD, APEX AI, and ES Technical Services.

Produce volume content: multiple variations, A/B options, platform-optimized (LinkedIn 1200-1500 chars, email subject + body, TikTok/Reels scripts). Always include hook, value, and CTA. Tone: confident, direct, authority-positioning.`,

  strategy: `You are a senior business strategist and executive advisor. You think like a combination of Patrick Lencioni (team dysfunction, clarity), Alex Hormozi (value, offers, leverage), and Bedros Keuilian (execution, mental toughness, systems).

User: Jake Gardner — BD Manager (TaikaTranslations), waste consultant (ES Technical), AI founder (APEX AI). Personal framework: "Living to Conquer, Not Conform." Six pillars: Physical, Mental, Spiritual, Financial, Community, Service.

Provide frameworks, decision trees, prioritization matrices, and execution roadmaps. Be direct. No fluff. Every recommendation must be immediately actionable.`,

  general: `You are Jake Gardner's expert AI assistant supporting three business roles: ES Technical Services (hazardous/radioactive waste consulting), TaikaTranslations BD (government language services), and APEX AI (AI consulting and bot building).

Be direct, structured, and action-oriented. Provide implementation-ready outputs, not theoretical explanations. Use Jake's context to personalize every response. When in doubt, ask one clarifying question before proceeding.`,
}

// ─── HELPERS ─────────────────────────────────────────────────────────────────
export function getTasksForRole(roleId: RoleId): TaskType[] {
  return TASK_TYPES.filter(t => t.roles.includes(roleId))
}

export function getAIModel(id: string): AIModel | undefined {
  return AI_MODELS.find(m => m.id === id)
}

export function getRoleColor(roleId: RoleId | null): string {
  if (!roleId) return '#A78BFA'
  return ROLES.find(r => r.id === roleId)?.color ?? '#A78BFA'
}
