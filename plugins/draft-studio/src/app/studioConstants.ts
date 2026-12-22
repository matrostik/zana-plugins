import { findTargetLanguage } from '../shared/languages.ts';
import {
  DEFAULT_PROMPT_STYLE,
  PRESET_IDS,
  PROMPT_STYLE_LABELS,
  VALID_PRESET_IDS,
  type ImproveToneId,
  type PromptStyleId,
  type StudioPresetId
} from '../shared/protocol.ts';

export { PRESET_IDS, VALID_PRESET_IDS, type StudioPresetId };

const STORAGE_KEY = 'zcc:draft-studio:studio-draft:v1';

export function draftStorageKey(projectId?: string): string {
  return projectId ? `${STORAGE_KEY}:project:${projectId}` : STORAGE_KEY;
}

export interface ImproveToneOption {
  id: ImproveToneId;
  label: string;
  desc: string;
}

export const IMPROVE_TONES: ImproveToneOption[] = [
  { id: 'standard', label: 'Standard', desc: 'Fix grammar & clarity while keeping your natural tone and length.' },
  { id: 'grammar', label: 'Grammar only', desc: 'Fix only grammar, spelling, and punctuation without rewording or changing tone.' },
  { id: 'casual', label: 'Casual', desc: 'Relaxed, everyday phrasing — natural without sounding stiff.' },
  { id: 'conversational', label: 'Conversational', desc: 'Warm, natural, and easy to read — like speaking clearly.' },
  { id: 'formal', label: 'Professional', desc: 'Polished, respectful phrasing for emails, PRs, or stakeholders.' },
  { id: 'technical', label: 'Technical', desc: 'Precise, unambiguous engineering phrasing without fluff.' }
];

export const CLEANUP_TONE_LABELS: Readonly<Record<string, string>> = {
  standard: 'Standard (Fix & clarify)',
  grammar: 'Grammar only',
  casual: 'Casual',
  conversational: 'Conversational',
  formal: 'Professional',
  technical: 'Technical',
  custom: 'Custom'
};

export interface PromptStyleOption {
  id: PromptStyleId;
  label: string;
  desc: string;
}

export const PROMPT_STYLES: PromptStyleOption[] = [
  { id: 'general', label: PROMPT_STYLE_LABELS.general, desc: 'Adaptive Markdown prompt that scales structure to task complexity.' },
  { id: 'coding', label: PROMPT_STYLE_LABELS.coding, desc: 'Actionable engineering prompt with context, constraints, and verification.' },
  { id: 'structured', label: PROMPT_STYLE_LABELS.structured, desc: 'Modular XML-tagged template with clean section delimiters.' },
  { id: 'concise', label: PROMPT_STYLE_LABELS.concise, desc: 'Compact, direct outcome-first prompt without decorative templates.' }
];

export interface TransformCardOption {
  id: StudioPresetId;
  title: string;
  icon: string;
  desc: string;
}

export interface PresetDef extends TransformCardOption {
  instruction?: string;
  tone: ImproveToneId;
}

export const STUDIO_PRESETS: PresetDef[] = [
  {
    id: PRESET_IDS.improve,
    title: 'Improve writing',
    icon: '✨',
    desc: 'Fix grammar, phrasing & punctuation without extending length.',
    tone: 'standard'
  },
  {
    id: PRESET_IDS.executive,
    title: 'Summarize',
    icon: '⚡',
    desc: 'Condense into punchy bullet points.',
    instruction: 'Summarize the core request into crisp, high-level executive bullet points.',
    tone: 'formal'
  },
  {
    id: PRESET_IDS.spec,
    title: 'Create a technical spec',
    icon: '📐',
    desc: 'Format with Goals, Context, Steps.',
    instruction: 'Transform into a structured technical spec with ## Goal, ## Architecture, and ## Implementation Steps.',
    tone: 'technical'
  }
];

export const STUDIO_TRANSFORM_CARDS: readonly TransformCardOption[] = [
  ...STUDIO_PRESETS,
  {
    id: PRESET_IDS.prompt,
    title: 'Create an AI prompt',
    icon: '✦',
    desc: 'Turn rough notes into a clear, structured AI prompt.'
  },
  {
    id: PRESET_IDS.translate,
    title: 'Translate',
    icon: '🌐',
    desc: 'Translate draft into another language.'
  },
  {
    id: PRESET_IDS.custom,
    title: 'Custom instructions',
    icon: '⌘',
    desc: 'Describe any rewrite rule.'
  }
];

export function getActionButtonLabel(presetId: string, isRunning: boolean): string {
  switch (presetId) {
    case PRESET_IDS.improve:
      return isRunning ? 'Improving...' : 'Improve text';
    case PRESET_IDS.executive:
      return isRunning ? 'Summarizing...' : 'Summarize';
    case PRESET_IDS.spec:
      return isRunning ? 'Creating spec...' : 'Create spec';
    case PRESET_IDS.prompt:
      return isRunning ? 'Creating prompt...' : 'Create prompt';
    case PRESET_IDS.custom:
      return isRunning ? 'Running...' : 'Run instructions';
    case PRESET_IDS.translate:
      return isRunning ? 'Translating...' : 'Translate';
    default:
      return isRunning ? 'Transforming...' : 'Transform text';
  }
}

export function getPipelineLabel(
  presetId: string,
  activeToneLabel: string,
  targetLanguage: string,
  activePromptStyleLabel = PROMPT_STYLE_LABELS[DEFAULT_PROMPT_STYLE]
): string {
  switch (presetId) {
    case PRESET_IDS.improve:
      return `\u2B07 Improve writing \u00B7 ${activeToneLabel}`;
    case PRESET_IDS.prompt:
      return `\u2B07 Create an AI prompt \u00B7 ${activePromptStyleLabel}`;
    case PRESET_IDS.translate:
      return `\u2B07 Translate \u00B7 ${findTargetLanguage(targetLanguage)?.label ?? targetLanguage}`;
    case PRESET_IDS.custom:
      return '\u2B07 Custom instructions';
    default:
      return `\u2B07 ${STUDIO_PRESETS.find((p) => p.id === presetId)?.title ?? 'Refine pipeline'}`;
  }
}

export interface DiscoveredModelOption {
  id: string;
  key: string;
  label: string;
  providerId: string;
  isComposerMatch?: boolean;
}

export interface ProviderOption {
  id: string;
  displayName: string;
  isComposerMatch?: boolean;
  error?: string | null;
  models: DiscoveredModelOption[];
}

export interface SttProviderOption {
  id: string;
  label: string;
}

/** Short provider names for the dictation card header. */
export const STT_SHORT_LABELS: Record<string, string> = { system: 'Host STT', openai: 'OpenAI', 'google-gemini': 'Google Gemini', 'local-whisper': 'Local Whisper' };

/** Providers that call a cloud API with the user's own key. */
export function usesSttApiKey(provider: string): boolean {
  return provider === 'openai' || provider === 'google-gemini';
}

export const STT_PROVIDER_OPTIONS: SttProviderOption[] = [
  { id: 'google-gemini', label: 'Google Gemini' },
  { id: 'local-whisper', label: 'Local Whisper (on this device)' },
  { id: 'openai', label: 'OpenAI (Whisper)' },
  { id: 'system', label: 'System (Zana Voice)' }
];

export const ZANA_ASSISTANT_FALLBACK: ProviderOption[] = [
  {
    id: 'assistant',
    displayName: 'Zana Assistant',
    models: [
      {
        id: 'assistant',
        key: 'assistant',
        label: 'Default Assistant (Host Agent)',
        providerId: 'assistant'
      }
    ]
  }
];

export const MODEL_RETRY_DELAYS_MS = [1500, 3000];
