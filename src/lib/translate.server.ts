import { GatewayError, generateResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { isLanguageCode, LANGUAGE_MAP, type LanguageCode } from "./babel";

export interface TranslateMessageInput {
  messageId: string;
  targetLanguages: LanguageCode[];
}

export interface TranslateMessageResult {
  translations: Partial<Record<LanguageCode, string>>;
  failedLanguages: LanguageCode[];
}

function extractOutputText(output: unknown): string | null {
  if (!Array.isArray(output)) return null;
  const chunks: string[] = [];
  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const record = item as { type?: unknown; content?: unknown };
    if (record.type !== "message" || !Array.isArray(record.content)) continue;
    for (const part of record.content) {
      if (!part || typeof part !== "object") continue;
      const contentPart = part as { type?: unknown; text?: unknown };
      if (contentPart.type === "output_text" && typeof contentPart.text === "string") {
        chunks.push(contentPart.text);
      }
    }
  }
  return chunks.length > 0 ? chunks.join("").trim() : null;
}

export async function translateMessageOnServer(
  input: TranslateMessageInput,
): Promise<TranslateMessageResult> {
  const { data: message, error: msgError } = await supabaseAdmin
    .from("messages")
    .select("id, original_text, source_language")
    .eq("id", input.messageId)
    .maybeSingle();

  if (msgError || !message || !isLanguageCode(message.source_language)) {
    return { translations: {}, failedLanguages: input.targetLanguages };
  }

  const sourceLanguage = message.source_language;
  const uniqueTargets = Array.from(
    new Set(input.targetLanguages.filter((lang) => lang !== sourceLanguage)),
  );

  if (uniqueTargets.length === 0) {
    return { translations: {}, failedLanguages: [] };
  }

  const { data: existingRows } = await supabaseAdmin
    .from("translations")
    .select("target_language, translated_text")
    .eq("message_id", message.id)
    .in("target_language", uniqueTargets);

  const translations: Partial<Record<LanguageCode, string>> = {};
  for (const row of existingRows ?? []) {
    if (isLanguageCode(row.target_language)) {
      translations[row.target_language] = row.translated_text;
    }
  }

  const missingLanguages = uniqueTargets.filter((lang) => !translations[lang]);
  if (missingLanguages.length === 0) {
    return { translations, failedLanguages: [] };
  }

  const sourceName = LANGUAGE_MAP[sourceLanguage].englishName;
  const targetsDescription = missingLanguages
    .map((code) => `${code} (${LANGUAGE_MAP[code].englishName})`)
    .join(", ");

  try {
    const response = await generateResponse({
      model: "openai/gpt-6-astra",
      reasoning: { effort: "low" },
      instructions:
        "You are a concise, natural real-time chat translator for a multilingual room. " +
        "Translate the user's chat message faithfully while preserving tone, punctuation, and brevity. " +
        "Do not add explanations, quotes, or notes. Return one entry per requested target language code.",
      input: [
        {
          role: "user",
          content:
            `Source language: ${sourceLanguage} (${sourceName})\n` +
            `Target languages: ${targetsDescription}\n` +
            `Message to translate:\n${message.original_text}`,
        },
      ],
      text: {
        format: {
          type: "json_schema",
          name: "babel_translations",
          strict: true,
          schema: {
            type: "object",
            properties: {
              items: {
                type: "array",
                items: {
                  type: "object",
                  properties: {
                    language: { type: "string", enum: missingLanguages },
                    text: { type: "string" },
                  },
                  required: ["language", "text"],
                  additionalProperties: false,
                },
              },
            },
            required: ["items"],
            additionalProperties: false,
          },
        },
      },
    });

    const rawJson = extractOutputText(response.output);
    if (!rawJson) {
      return { translations, failedLanguages: missingLanguages };
    }

    const parsed = JSON.parse(rawJson) as {
      items?: Array<{ language?: unknown; text?: unknown }>;
    };
    const rowsToInsert: Array<{
      message_id: string;
      target_language: LanguageCode;
      translated_text: string;
    }> = [];

    for (const item of parsed.items ?? []) {
      if (
        typeof item.language === "string" &&
        isLanguageCode(item.language) &&
        missingLanguages.includes(item.language) &&
        typeof item.text === "string" &&
        item.text.trim().length > 0
      ) {
        const clean = item.text.trim();
        translations[item.language] = clean;
        rowsToInsert.push({
          message_id: message.id,
          target_language: item.language,
          translated_text: clean,
        });
      }
    }

    if (rowsToInsert.length > 0) {
      const { error: upsertError } = await supabaseAdmin
        .from("translations")
        .upsert(rowsToInsert, {
          onConflict: "message_id,target_language",
          ignoreDuplicates: true,
        });
      if (upsertError) {
        console.error("[translate] Failed to cache translations:", upsertError.message);
      }
    }

    const failedLanguages = missingLanguages.filter((lang) => !translations[lang]);
    return { translations, failedLanguages };
  } catch (err) {
    if (err instanceof GatewayError) {
      console.error("[translate] GatewayError:", err.code, err.httpStatus, err.ids);
    } else {
      console.error("[translate] Unexpected error:", err);
    }
    return { translations, failedLanguages: missingLanguages };
  }
}