// One-off: register the webhook and publish the command list.
//
// Run once after deploying, and again only if the URL or secret changes:
//   node scripts/telegram/setup.mjs
//   node scripts/telegram/setup.mjs --status     (read current registration)
//   node scripts/telegram/setup.mjs --delete     (unregister)
//
// Deliberately NOT called from the server on boot. On Vercel every cold start
// is a fresh boot, so a setWebhook there would fire a Telegram API call on an
// unpredictable fraction of requests, add latency to whichever student's
// request triggered it, and rewrite the registration while updates are in
// flight. Registration is a deployment step, not request-path work.
import "../db/load-env.mjs";

const API = "https://api.telegram.org";
const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
const secret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();

if (!token) {
  console.error("✗ TELEGRAM_BOT_TOKEN غير مضبوط.");
  process.exit(1);
}

function appUrl() {
  const configured = process.env.PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim() || process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "").replace(/\/$/, "")}`;
  return "https://ajzakhana-platform.vercel.app";
}

async function call(method, body = {}) {
  const response = await fetch(`${API}/bot${token}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const payload = await response.json().catch(() => null);
  if (!payload?.ok) throw new Error(`${method}: ${payload?.description ?? response.status}`);
  return payload.result;
}

const webhookUrl = `${appUrl()}/api/telegram/webhook`;

try {
  const me = await call("getMe");
  console.log(`✓ البوت: @${me.username} (${me.first_name})`);

  if (process.argv.includes("--status")) {
    const info = await call("getWebhookInfo");
    console.log(`  url: ${info.url || "(غير مسجّل)"}`);
    console.log(`  pending: ${info.pending_update_count}`);
    if (info.last_error_message) console.log(`  آخر خطأ: ${info.last_error_message}`);
    process.exit(0);
  }

  if (process.argv.includes("--delete")) {
    await call("deleteWebhook", { drop_pending_updates: true });
    console.log("✓ أُلغي تسجيل الويب هوك.");
    process.exit(0);
  }

  if (!secret) {
    // Without it the route rejects every update, so registering would point
    // Telegram at an endpoint guaranteed to 403.
    console.error("✗ TELEGRAM_WEBHOOK_SECRET غير مضبوط. الويب هوك سيرفض كل التحديثات.");
    process.exit(1);
  }

  await call("setWebhook", {
    url: webhookUrl,
    secret_token: secret,
    allowed_updates: ["message"],
    drop_pending_updates: true,
  });
  console.log(`✓ سُجّل الويب هوك: ${webhookUrl}`);

  await call("setMyCommands", {
    commands: [
      { command: "start", description: "ربط حسابك بأجزخانة" },
      { command: "me", description: "اعرف streak وإحصائياتك" },
    ],
  });
  console.log("✓ سُجّلت الأوامر: /start و /me");

  const info = await call("getWebhookInfo");
  console.log(`✓ التحقق: ${info.url}`);
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(1);
}
