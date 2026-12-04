import { supabaseAdmin } from "@/integrations/supabase/client.server";

export interface ResetRoomResult {
  ok: boolean;
}

/**
 * Clears all round progress (tower blocks, translations, messages, and participants)
 * for a room when the last online participant leaves.
 */
export async function resetRoomOnServer(roomId: string): Promise<ResetRoomResult> {
<<<<<<< HEAD
  if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    return { ok: false };
  }

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  const { error: blocksError } = await supabaseAdmin
    .from("tower_blocks")
    .delete()
    .eq("room_id", roomId);

  if (blocksError) {
    console.error("[room-reset] Failed to delete tower_blocks:", blocksError.message);
    return { ok: false };
  }

  const { data: msgRows, error: msgFetchError } = await supabaseAdmin
    .from("messages")
    .select("id")
    .eq("room_id", roomId);

  if (msgFetchError) {
    console.error("[room-reset] Failed to list messages:", msgFetchError.message);
    return { ok: false };
  }

  const msgIds = (msgRows ?? []).map((row) => row.id);
  if (msgIds.length > 0) {
    const { error: transError } = await supabaseAdmin
      .from("translations")
      .delete()
      .in("message_id", msgIds);

    if (transError) {
      console.error("[room-reset] Failed to delete translations:", transError.message);
      return { ok: false };
    }
  }

  const { error: messagesError } = await supabaseAdmin
    .from("messages")
    .delete()
    .eq("room_id", roomId);

  if (messagesError) {
    console.error("[room-reset] Failed to delete messages:", messagesError.message);
    return { ok: false };
  }

  const { error: participantsError } = await supabaseAdmin
    .from("participants")
    .delete()
    .eq("room_id", roomId);

  if (participantsError) {
    console.error("[room-reset] Failed to delete participants:", participantsError.message);
    return { ok: false };
  }

  return { ok: true };
}
