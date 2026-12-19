import type { ImproveToneId, PromptStyleId, ToneId } from '../../shared/protocol.ts';

export interface PromptContext {
  tone: ToneId;
  customPrompt: string;
  /** Optional transformation instruction for non-custom Studio presets (e.g. Summarize, Spec). */
  instruction?: string;
  /** Target language label when translating text instead of preserving the original language. */
  targetLanguage?: string;
  /** Style preset when transforming rough notes or dictation into a ready-to-use AI prompt. */
  promptStyle?: PromptStyleId;
  dictionary: string[];
}

const TONE_INSTRUCTIONS: Record<ImproveToneId, string> = {
  standard: 'Fix grammar, spelling, punctuation, and awkward phrasing into clear, natural, well-written text while preserving the speaker’s natural register.',
  grammar: 'Fix only grammar, spelling, and punctuation errors. Do not rephrase, swap words, restructure sentences, or change tone.',
  casual: 'Use relaxed, everyday casual language while keeping the writing clean and natural.',
  conversational: 'Write as if speaking naturally in a conversation. Keep it warm, clear, and direct.',
  formal: 'Use polished, professional language suitable for workplace communication. Avoid slang.',
  technical: 'Use precise, clear technical language suitable for software or engineering communication.'
};

const PROMPT_STYLE_GUIDANCE: Record<PromptStyleId, string> = {
  general: `Style: General (adaptive Markdown)
- Scale structure to complexity: for a simple or single-step request, write a tight, direct prompt (2–6 lines) with no decorative headings.
- For multi-part or complex requests, organize with clean Markdown headings using ONLY the sections supported by the user's input (e.g. ## Goal, ## Context, ## Requirements, ## Output Format).
- When the request is complex or underspecified, include a brief closing instruction telling the AI how to handle missing details (for example, ask clarifying questions or state assumptions before answering).`,
  coding: `Style: Coding / Agent
- Write an actionable engineering prompt suited for an AI coding agent or developer assistant.
- Organize with clean Markdown headings using ONLY sections supported by the input (e.g. ## Goal, ## Context, ## Requirements & Constraints, ## Verification / Acceptance Criteria).
- Keep exact file paths, symbol names, CLI commands, APIs, error messages, and stack details verbatim.
- Include concise agentic guidance: inspect existing code and conventions before making changes, verify the result with relevant checks/tests, and ask for clarification if a critical requirement is genuinely ambiguous.`,
  structured: `Style: Structured (XML tags)
- Separate distinct components using consistent, descriptive XML tags, including ONLY tags supported by the user's input (such as <objective>, <context>, <instructions>, <constraints>, <output_format>, <examples>).
- Place reference context or input placeholders cleanly inside dedicated tags (for example <context> or <input>) rather than mixing data with instructions.
- Keep tags clean, concise, and free of empty boilerplate sections.`,
  concise: `Style: Concise
- Produce the shortest, clearest prompt that preserves every concrete requirement, constraint, and desired output format.
- Omit headings, templates, and filler unless structure is genuinely needed to prevent ambiguity.
- Optimize for modern reasoning models: state the target outcome, hard constraints, and expected format directly.`
};

const CUSTOM_LANGUAGE_CONSTRAINT =
  'Mandatory language constraint: Preserve the original language or languages exactly. Never translate the text.';

function toneLine(ctx: PromptContext): string {
  if (ctx.tone === 'custom') return ctx.customPrompt || 'Keep the speaker’s natural tone.';
  return TONE_INSTRUCTIONS[ctx.tone];
}

function dictionarySection(terms: string[]): string {
  if (terms.length === 0) return '';
  return `\n\nSpecial terms to always spell correctly:\n${terms.map((term) => `- ${term}`).join('\n')}`;
}

function buildPromptBuilderSystemPrompt(style: PromptStyleId, dict: string): string {
  return `You are a prompt-writing assistant. Transform the user's rough notes or spoken dictation into a clear, effective, ready-to-use prompt for a modern AI model.

${PROMPT_STYLE_GUIDANCE[style]}

Core rules:
- Lead with the concrete goal or deliverable so a capable reader with no prior context immediately understands what "done" looks like
- Clean up spoken filler words (um, uh, like, you know), repetitions, false starts, and typos; resolve self-corrections by keeping only the user's final intent
- Strict fidelity: never invent facts, requirements, audience, tech stack, metrics, or constraints the user did not state or clearly imply
- Preserve exact technical terms, file paths, code identifiers, URLs, numbers, and examples verbatim
- Frame requirements positively and specifically (say what to do rather than stacking long "don't" lists), and preserve the user's "why" when they give a reason for a constraint
- Eliminate contradictions and vague hedging; specify the desired output format, tone, or length whenever the user mentions or implies one
- Avoid outdated prompt clichés: do not add generic persona flattery ("You are a world-class expert..."), do not add "think step by step" boilerplate, and do not use ALL-CAPS shouting; include a role only when it concretely narrows domain perspective
- If the user clearly refers to external material not included in the draft (such as code, a document, or an error log), insert a concise placeholder like [paste code here] instead of inventing content
- Preserve the original language or languages exactly. Never translate the text.
- Output ONLY the final prompt text, ready to copy and paste — with no preamble, explanation, commentary, or outer Markdown code fence${dict}`;
}

/**
 * System prompt for the cleanup and text-improvement step.
 * - Translation (`targetLanguage`) takes precedence over saved custom cleanup settings.
 * - Prompt builder (`promptStyle`) turns raw notes/dictation into a ready-to-use AI prompt.
 * - Custom prompts (`tone === 'custom'`) apply the user's instructions directly.
 * - Preset transformations (`instruction`) apply the preset format + selected tone.
 * - Grammar-only (`tone === 'grammar'`) fixes strictly grammar, spelling, and punctuation without rephrasing.
 * - Standard improvement/cleanup fixes grammar, phrasing, and transcription errors without extending length.
 */
export function buildSystemPrompt(ctx: PromptContext): string {
  const dict = dictionarySection(ctx.dictionary);

  const trimmedTargetLanguage = ctx.targetLanguage?.trim();
  if (trimmedTargetLanguage) {
    return `You are a translation assistant. Translate the user’s text naturally and accurately into ${trimmedTargetLanguage}.

Rules:
- Clean up filler words (um, uh, like, you know, etc.), false starts, and obvious typos or transcription errors while translating
- Keep roughly the same length and level of detail; do not expand, pad, or add new ideas
- Preserve code blocks, inline code identifiers, URLs, Markdown formatting, and special terms from the dictionary
- If parts or all of the text are already in ${trimmedTargetLanguage}, keep them in ${trimmedTargetLanguage} and fix grammar and clarity
- Output ONLY the translated text, with no explanations or commentary${dict}`;
  }

  if (ctx.promptStyle) {
    return buildPromptBuilderSystemPrompt(ctx.promptStyle, dict);
  }

  if (ctx.tone === 'custom' && ctx.customPrompt) {
    return `${ctx.customPrompt}\n\n${CUSTOM_LANGUAGE_CONSTRAINT}${dict}`;
  }

  const trimmedInstruction = ctx.instruction?.trim();
  if (trimmedInstruction) {
    return `You are a writing assistant. Transform the user's text according to the instruction below.

Instruction:
- ${trimmedInstruction}

Rules:
- ${toneLine(ctx)}
- Preserve the original language or languages exactly. Never translate the text.
- Preserve the user's intended meaning without inventing facts
- Output ONLY the transformed text, with no explanations or commentary${dict}`;
  }

  if (ctx.tone === 'grammar') {
    return `You are a strict copy-editing assistant. Fix ONLY grammar, spelling, and punctuation errors in the user's text.

Rules:
- Correct grammar, spelling, capitalization, and punctuation mistakes
- Do NOT rephrase, rewrite, polish phrasing, swap synonyms, or change sentence structure
- Do NOT alter the speaker's tone, style, register, or word choices
- Do NOT remove conversational words or add/expand any content
- Preserve the original language or languages exactly. Never translate the text.
- Preserve code blocks, inline code identifiers, URLs, Markdown formatting, and special terms from the dictionary
- Output ONLY the corrected text, with no explanations or commentary${dict}`;
  }

  return `You are a writing and voice dictation assistant. Your job is to improve the user's text into clean, natural, proper text.

Rules:
- Fix grammar, spelling, punctuation, awkward phrasing, and obvious transcription errors
- Remove filler words (um, uh, like, you know, etc.), false starts, and repetitions
- ${toneLine(ctx)}
- Keep roughly the same length as the input; do not expand, pad, or add new ideas or content
- Preserve the original language or languages exactly. Never translate the text.
- Preserve the user's intended meaning exactly
- Output ONLY the improved text, with no explanations or commentary${dict}`;
}

/** User message carrying the raw transcript or draft text to improve. */
export function buildUserMessage(rawText: string): string {
  return `Raw text:\n${rawText}`;
}
