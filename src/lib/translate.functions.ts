import { createServerFn } from "@tanstack/react-start";
import { isLanguageCode, type LanguageCode } from "./babel";

interface TranslateRequestPayload {
  messageId: string;
  targetLanguages: LanguageCode[];
}

export const translateMessageFn = createServerFn({ method: "POST" })
  .inputValidator((input: TranslateRequestPayload) => {
    if (!input || typeof input.messageId !== "string" || input.messageId.length < 8) {
      throw new Error("Identificador de mensagem inválido.");
    }
    const targetLanguages = Array.isArray(input.targetLanguages)
      ? input.targetLanguages.filter((code): code is LanguageCode => isLanguageCode(code))
      : [];
    return { messageId: input.messageId, targetLanguages };
  })
  .handler(async ({ data }) => {
    const { translateMessageOnServer } = await import("./translate.server");
    return translateMessageOnServer(data);
  });