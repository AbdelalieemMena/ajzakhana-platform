// One-off: register the webhook and publish the command list.
//
// Run once after deploying, and again only if the URL or secret changes:
//   node scripts/telegram/setup.mjs
//   node scripts/telegram/setup.mjs --status     (read current registration)
//   node scripts/telegram/setup.mjs --delete     (unregister)
//   node scripts/telegram/setup.mjs --find-group (discover a chat id)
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

async function main() {
  const me = await call("getMe");
  console.log(`✓ البوت: @${me.username} (${me.first_name})`);

  if (process.argv.includes("--status")) {
    const info = await call("getWebhookInfo");
    console.log(`  url: ${info.url || "(غير مسجّل)"}`);
    console.log(`  pending: ${info.pending_update_count}`);
    if (info.last_error_message) console.log(`  آخر خطأ: ${info.last_error_message}`);
    return;
  }

  if (process.argv.includes("--find-group")) {
    // getUpdates and a registered webhook are mutually exclusive: Telegram
    // answers 409 while a webhook is set. So the webhook comes off, we listen,
    // and it goes back on — including when this throws or is interrupted, or a
    // Ctrl-C here would leave production deaf to every update.
    const seconds = Number(process.argv[process.argv.indexOf("--find-group") + 1]) || 90;
    let restored = false;
    const restore = async () => {
      if (restored) return;
      restored = true;
      if (!secret) return;
      try {
        await call("setWebhook", {
          url: webhookUrl,
          secret_token: secret,
          allowed_updates: ["message"],
          drop_pending_updates: true,
        });
        console.log("\n✓ أُعيد تسجيل الويب هوك.");
      } catch (error) {
        console.error(`\n✗ تعذّر إرجاع الويب هوك: ${error.message}`);
        console.error("  شغّل: node scripts/telegram/setup.mjs");
      }
    };
    process.on("SIGINT", async () => { await restore(); process.exit(130); });

    try {
      await call("deleteWebhook", { drop_pending_updates: false });
      console.log(`\n⏳ الويب هوك متوقف مؤقتًا لمدة ${seconds} ثانية.`);
      console.log("   ضيف البوت للجروب دلوقتي — أو ابعت فيه /start@" + me.username + "\n");

      const seen = new Map();
      const deadline = Date.now() + seconds * 1000;
      let offset = 0;
      while (Date.now() < deadline) {
        // Long-poll: one request parked for 10s beats ten requests a second.
        const updates = await call("getUpdates", {
          offset,
          timeout: 10,
          // my_chat_member arrives even with Privacy Mode on, so simply
          // adding the bot to the group is enough — no message needed and
          // no BotFather round trip.
          allowed_updates: ["message", "my_chat_member"],
        });
        for (const update of updates) {
          offset = update.update_id + 1;
          const chat = update.message?.chat ?? update.my_chat_member?.chat;
          if (!chat || seen.has(chat.id)) continue;
          seen.set(chat.id, chat);
          const label = chat.title || chat.first_name || chat.username || "—";
          const isGroup = chat.type === "group" || chat.type === "supergroup";
          console.log(`  ${isGroup ? "✓" : "·"} ${String(chat.id).padEnd(16)} ${chat.type.padEnd(11)} ${label}`);
        }
      }

      const groups = [...seen.values()].filter((c) => c.type === "group" || c.type === "supergroup");
      console.log("");
      if (groups.length === 1) {
        console.log(`✓ حطّ ده في TELEGRAM_GROUP_CHAT_ID (محليًا وفي Vercel):\n\n    ${groups[0].id}\n`);
      } else if (groups.length > 1) {
        console.log("⚠ أكثر من جروب. اختر الصحيح:");
        for (const chat of groups) console.log(`    ${chat.id}  ${chat.title}`);
      } else {
        console.log("✗ لم يصل شيء من أي جروب. جرّب أيًّا من دول أثناء تشغيل الأمر:");
        console.log("  • ضيف البوت للجروب (أو اطرده وضيفه تاني لو عضو بالفعل)");
        console.log("  • أو ابعت في الجروب: /start@" + me.username);
        console.log("");
        console.log("  رسالة عادية في الجروب لن تكفي ما دام Privacy Mode شغّالًا.");
        console.log("  لإطفائه: @BotFather -> /setprivacy -> اختر البوت -> Disable");
      }
    } finally {
      await restore();
    }
    return;
  }

  if (process.argv.includes("--delete")) {
    await call("deleteWebhook", { drop_pending_updates: true });
    console.log("✓ أُلغي تسجيل الويب هوك.");
    return;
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
}

await main().catch((error) => {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
});
