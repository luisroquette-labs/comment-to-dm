export const PRIVATE_REPLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_ATTEMPTS = 30;

// 551: the person cannot receive messages. 10/2534022: the private-reply window has closed.
export function isPermanentRecipientError(code?: number, subcode?: number): boolean {
  return code === 551 || (code === 10 && subcode === 2534022);
}

export function failureOutcome({
  attempts,
  createdAt,
  now = Date.now(),
  code,
  subcode,
}: {
  attempts: number;
  createdAt: string;
  now?: number;
  code?: number;
  subcode?: number;
}): {
  status: "commented" | "failed";
  postFailReply: boolean;
} {
  const terminal =
    isPermanentRecipientError(code, subcode) ||
    now - new Date(createdAt).getTime() > PRIVATE_REPLY_WINDOW_MS ||
    attempts >= MAX_ATTEMPTS;
  return { status: terminal ? "failed" : "commented", postFailReply: terminal };
}

export async function retryWrite(write: () => PromiseLike<{ error: unknown }>, tries = 3, delayMs = 500): Promise<boolean> {
  for (let i = 0; i < tries; i++) {
    const { error } = await write();
    if (!error) return true;
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
  }
  return false;
}
