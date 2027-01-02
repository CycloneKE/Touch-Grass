import { evenBrackets } from '../shared/answerHints.ts';
import { BRAND_NAME } from '../shared/brand.ts';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';
import {
  normalizeLanguageMix,
  type DifficultyTier,
  type EnergyLevel,
  type LanguageMix,
  type OccasionType,
  type PlayMode,
  type PromptItem,
  type RoundFormat,
} from '../shared/types.ts';

const AI_REQUEST_TIMEOUT_MS = 18_000;

export class AiGenerationTimeoutError extends Error {
  constructor(message = 'AI prompt generation timed out after 18 seconds. Please tap Retry.') {
    super(message);
    this.name = 'AiGenerationTimeoutError';
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface GenerateRoundInput {
  topic: string;
  mode: PlayMode;
  occasion: OccasionType;
  energy: EnergyLevel;
  languageMix: LanguageMix;
  format?: RoundFormat | 'mixed';
  count?: number;
}

export async function generateCustomAiRound(input: GenerateRoundInput): Promise<PromptItem[]> {
  const ai = getAiClient();
  const count = Math.min(Math.max(input.count ?? 4, 2), 6);
  const safeTopic = input.topic.trim().slice(0, 80);

  const normalizedLanguage = normalizeLanguageMix(input.languageMix);

  const languageGuidance =
    normalizedLanguage === 'swahili'
      ? 'Write the prompt, all 4 options, and the culturalNote strictly in natural, fluent Kenyan Kiswahili (for sheng_bluff only, keep the authentic Kenyan Sheng slang word intact while framing the question, options, and explanation in Kiswahili).'
      : 'Write crisp, lively English infused with authentic Kenyan and East African cultural depth (avoid explaining Kenyan slang as if talking to a tourist).';

  const formatGuidance =
    input.format && input.format !== 'mixed'
      ? `Focus all ${count} prompts on the "${input.format}" round style.`
      : `Mix formats across trivia (kcpe_revenge, matatu_madness, mama_mboga, name_the_jam, music_history, roots, made_in_africa, county_clash, pub_nostalgia, football, sports, movies, pop_culture, online_life), kitendawili riddles/methali, sheng_bluff slang, and icebreaker challenges.`;

  const systemInstruction = `You are the lead cultural writer for "${BRAND_NAME}", a Kenyan TV and phone party game.
Write witty, challenging, authentic prompts rooted in Kenyan and East African everyday life, plus 90s-2000s Kenyan TV and Cartoon Network / Disney Channel / Nickelodeon pub nostalgia when relevant.
STRICT RULES:
- Aim at Kenyan natives and tipsy pub quiz squads: avoid beginner/tourist-level trivia or basic textbook riddles.
- All 3 wrong options MUST be tempting, plausible, and from the same category/era (near-miss dates, rival shows, look-alike Sheng meanings, neighbouring regions)—never throwaway jokes.
- The right option must not stand out: same length and style as the wrong ones, and no word from the question that only the right option repeats. Kenyans are multilingual, so NEVER add a translation or explanation in brackets to any option, and never translate the answer inside the question.
- Never include political attacks, tribal stereotypes, or ethnic "versus" jokes.
- For music clues (name_the_jam), NEVER quote song lyrics (copyright risk). Describe the song in your own words using release year/era, genre, artist hint, what the hook or story is about, and where it was famous, then ask for the song or artist.
- Any question for sheng_bluff must feature genuine urban Kenyan Sheng slang used by locals, not standard dictionary Swahili.
- Keep prompt text punchy and readable from 3 meters away on a TV screen (max 180 characters).
- ${languageGuidance}
- Mode: ${input.mode}, Occasion: ${input.occasion}, Energy: ${input.energy}.
- ${formatGuidance}
- Every item must include 4 distinct options (with index 0 as the correct answer—the game engine shuffles options automatically—OR for icebreaker couple_match/would_you_rather include 2-4 relatable options) and a warm 1-sentence culturalNote.`;

  const controller = new AbortController();
  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    timeoutId = setTimeout(() => {
      controller.abort();
      reject(new AiGenerationTimeoutError());
    }, AI_REQUEST_TIMEOUT_MS);
  });

  let responseText = '';
  try {
    const response = await Promise.race([
      ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: `Generate ${count} custom East African party game prompts on the topic: "${safeTopic}".`,
        config: {
          abortSignal: controller.signal,
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.MINIMAL },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                format: {
                  type: Type.STRING,
                  description:
                    'One of: kitendawili, sheng_bluff, kcpe_revenge, matatu_madness, mama_mboga, name_the_jam, music_history, roots, made_in_africa, county_clash, pub_nostalgia, football, sports, movies, pop_culture, online_life, icebreaker',
                },
                tier: {
                  type: Type.STRING,
                  description: 'One of: rahisi, kati, ngumu',
                },
                prompt: {
                  type: Type.STRING,
                  description: 'Short, punchy TV-readable question or challenge.',
                },
                options: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '4 answer choices where index 0 is the correct answer (or 2-4 choices for icebreakers).',
                },
                culturalNote: {
                  type: Type.STRING,
                  description: 'Warm 1-sentence explanation or Sheng/Swahili translation shown on reveal.',
                },
                icebreakerSubType: {
                  type: Type.STRING,
                  description: 'Optional for icebreaker format: couple_match, most_likely, would_you_rather, or dare_story.',
                },
              },
              required: ['format', 'tier', 'prompt', 'options', 'culturalNote'],
            },
          },
        },
      }),
      timeoutPromise,
    ]);
    responseText = (response.text ?? '[]').trim();
  } catch (err) {
    if (err instanceof AiGenerationTimeoutError || (err instanceof Error && err.name === 'AbortError')) {
      throw new AiGenerationTimeoutError();
    }
    throw err;
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }

  const cleanedJson = responseText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  const parsed = JSON.parse(cleanedJson || '[]') as Array<{
    format?: string;
    tier?: string;
    prompt: string;
    options: string[];
    culturalNote: string;
    icebreakerSubType?: string;
  }>;

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('Could not build custom prompts for that topic. Please tap Retry.');
  }

  const validFormats: RoundFormat[] = [
    'kitendawili',
    'sheng_bluff',
    'kcpe_revenge',
    'matatu_madness',
    'mama_mboga',
    'name_the_jam',
    'music_history',
    'roots',
    'made_in_africa',
    'county_clash',
    'pub_nostalgia',
    'football',
    'movies',
    'pop_culture',
    'online_life',
    'sports',
    'icebreaker',
  ];
  const validTiers: DifficultyTier[] = ['rahisi', 'kati', 'ngumu'];

  return parsed.slice(0, count).map((entry, idx) => {
    const format: RoundFormat = validFormats.includes(entry.format as RoundFormat)
      ? (entry.format as RoundFormat)
      : 'county_clash';
    const tier: DifficultyTier = validTiers.includes(entry.tier as DifficultyTier)
      ? (entry.tier as DifficultyTier)
      : 'kati';
    const options = Array.isArray(entry.options) && entry.options.length >= 2
      ? evenBrackets(entry.options.slice(0, 4))
      : ['Option A', 'Option B', 'Option C', 'Option D'];

    return {
      id: `ai-${Date.now()}-${idx}`,
      format,
      tier,
      modes: [input.mode, 'squad', 'couples', 'big_room'],
      occasions: [input.occasion],
      energies: [input.energy],
      prompt: entry.prompt,
      options,
      correctIndex: 0,
      answer: options[0],
      culturalNote: entry.culturalNote,
      icebreakerSubType:
        format === 'icebreaker'
          ? ((entry.icebreakerSubType as PromptItem['icebreakerSubType']) || 'would_you_rather')
          : undefined,
      isAiGenerated: true,
    };
  });
}
