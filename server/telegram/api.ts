// Telegram Bot API over fetch. No client library.
//
// Three reasons this is hand-rolled rather than telegraf:
//
// 1. telegraf's value is its long-polling loop, middleware and session store.
//    None of that survives a serverless function that exists for the length of
//    one request, so what would be imported is a framework to call three
//    endpoints: sendMessage, setWebhook, setMyCommands.
// 2. Adding a dependency means editing package.json, and this repo installs on
//    Vercel with `pnpm install --frozen-lockfile`. A package.json that moves
//    without pnpm-lock.yaml moving with it fails the build outright.
// 3. NFR-CST-01 is about not taking on what the project cannot carry. A bot
//    that is 120 lines of fetch is carried; a transitive tree is not.
//
// Node 18+ has global fetch, and this project runs Node 20+ on Vercel.
import { TELEGRAM_API_BASE, type TelegramButton } from "../../shared/telegram.js";

export class TelegramNotConfiguredError extends Error {
  constructor() {
    super("TELEGRAM_BOT_TOKEN is not set");
    this.name = "TelegramNotConfiguredError";
  }
}

export function telegramBotToken(): string | null {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || null;
}

export function telegramGroupChatId(): string | null {
  return process.env.TELEGRAM_GROUP_CHAT_ID?.trim() || null;
}

export function telegramWebhookSecret(): string {
  return process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || "";
}

/**
 * Public origin of the app, for deep links and setWebhook.
 *
 * Read from the environment rather than hard-coded: the same code runs on a
 * preview deployment, and a hard-coded production URL there would register the
 * preview's webhook against production and silently steal its updates.
 */
export function appUrl(): string {
  const configured = process.env.PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  return "https://ajzakhana-platform.vercel.app";
}

type TelegramResponse<T> = { ok: true; result: T } | { ok: false; description?: string; error_code?: number };

async function callTelegram<T>(method: string, body: unknown): Promise<T> {
  const token = telegramBotToken();
  if (!token) throw new TelegramNotConfiguredError();

  // Bounded: a hung call must not eat the function's 30s budget and take the
  // request down with it.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);
  try {
    const response = await fetch(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const payload = (await response.json().catch(() => null)) as TelegramResponse<T> | null;
    if (!payload || !payload.ok) {
      // Never log the payload wholesale: a sendMessage echo can carry the chat
      // and the student's name, and the token is in the URL, never the body.
      throw new Error(`Telegram ${method} failed: ${payload && "description" in payload ? payload.description : response.status}`);
    }
    return payload.result;
  } finally {
    clearTimeout(timer);
  }
}

function inlineKeyboard(buttons: TelegramButton[][]) {
  return buttons.length ? { reply_markup: { inline_keyboard: buttons } } : {};
}

export async function sendMessage(input: {
  chatId: string | number;
  text: string;
  buttons?: TelegramButton[][];
  replyToMessageId?: number;
}) {
  return callTelegram<{ message_id: number }>("sendMessage", {
    chat_id: input.chatId,
    text: input.text,
    parse_mode: "Markdown",
    // Link previews turn a two-line reminder into a card the size of the screen.
    disable_web_page_preview: true,
    ...(input.replyToMessageId ? { reply_to_message_id: input.replyToMessageId } : {}),
    ...inlineKeyboard(input.buttons ?? []),
  });
}

export async function setWebhook(url: string, secret: string) {
  return callTelegram<boolean>("setWebhook", {
    url,
    secret_token: secret,
    // Only what the bot handles. Fewer updates means fewer cold starts.
    allowed_updates: ["message"],
    drop_pending_updates: true,
  });
}

export async function deleteWebhook() {
  return callTelegram<boolean>("deleteWebhook", { drop_pending_updates: true });
}

export async function getWebhookInfo() {
  return callTelegram<{ url: string; pending_update_count: number; last_error_message?: string }>(
    "getWebhookInfo",
    {}
  );
}

export async function setMyCommands(commands: ReadonlyArray<{ command: string; description: string }>) {
  return callTelegram<boolean>("setMyCommands", { commands });
}

export async function getMe() {
  return callTelegram<{ id: number; username: string; first_name: string }>("getMe", {});
}
