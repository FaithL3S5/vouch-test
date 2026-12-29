import { z } from 'zod';
import type { SourceEntry } from '../ingest/source-entry.js';
import type { EntryLabeler } from './entry-labeler.js';
import { EXTRACTION_INSTRUCTION, buildExtractionInput } from './extraction-prompt.js';
import { extractionSchema, type ExtractedFact } from './extraction-schema.js';
import { ModelRequestError } from './model-request-error.js';

const GROQ_CHAT_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = 'openai/gpt-oss-120b';
const REQUEST_TIMEOUT_MS = 30_000;

const completionSchema = z.object({
  choices: z.array(z.object({ message: z.object({ content: z.string() }) })).min(1),
});

export class GroqLabeler implements EntryLabeler {
  readonly model = process.env.GROQ_MODEL || DEFAULT_MODEL;

  async label(entries: SourceEntry[], knownFacts: ExtractedFact[]): Promise<ExtractedFact[]> {
    const response = await fetch(GROQ_CHAT_URL, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify(this.buildRequest(entries, knownFacts)),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw await ModelRequestError.fromResponse(response);

    const completion = completionSchema.parse(await response.json());
    return extractionSchema.parse(JSON.parse(completion.choices[0]!.message.content)).facts;
  }

  private buildRequest(entries: SourceEntry[], knownFacts: ExtractedFact[]) {
    return {
      model: this.model,
      temperature: 0,
      seed: 7,
      reasoning_effort: 'low',
      messages: [
        { role: 'system', content: EXTRACTION_INSTRUCTION },
        { role: 'user', content: buildExtractionInput(entries, knownFacts) },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'handover_facts',
          strict: true,
          schema: z.toJSONSchema(extractionSchema),
        },
      },
    };
  }
}
