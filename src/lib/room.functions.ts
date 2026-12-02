import { createServerFn } from "@tanstack/react-start";

interface ResetRoomPayload {
  roomId: string;
}

export const resetRoomFn = createServerFn({ method: "POST" })
  .inputValidator((input: ResetRoomPayload) => {
    if (!input || typeof input.roomId !== "string" || input.roomId.length < 8) {
      throw new Error("Identificador de sala inválido.");
    }
    return { roomId: input.roomId };
  })
  .handler(async ({ data }) => {
    const { resetRoomOnServer } = await import("./room.server");
    return resetRoomOnServer(data.roomId);
  });
