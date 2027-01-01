// MIZAN OCR proxy — Gemini vision, key stays server-side.
// Deploy: supabase functions deploy ocr --project-ref <REF>
// Secrets: GEMINI_KEY, DAILY_LIMIT (default 30)
import { serve } from "https://deno.land/std@0.224.0/http/server.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type, x-device-id",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MODEL = "gemini-3.1-flash-lite";
const LIMIT = parseInt(Deno.env.get("DAILY_LIMIT") || "30", 10);
const hits = new Map<string, { day: string; n: number }>();

function today() { return new Date().toISOString().slice(0, 10); }

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "POST only" }, 405);

  const device = req.headers.get("x-device-id") || "";
  if (!device) return json({ error: "missing x-device-id" }, 400);

  const d = today();
  const rec = hits.get(device);
  const used = rec && rec.day === d ? rec.n : 0;
  if (used >= LIMIT) return json({ error: "daily_limit", limit: LIMIT, used }, 429);

  let body: { image?: string; mime?: string };
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }
  if (!body.image) return json({ error: "missing image (base64)" }, 400);

  const key = Deno.env.get("GEMINI_KEY");
  if (!key) return json({ error: "server not configured" }, 500);

  const prompt =
    "استخرج كل النص العربي من هذه الصورة حرفيًا كما هو مطبوع أو مكتوب، سطرًا بسطر، بدون أي شرح أو تعليق أو ترجمة. " +
    "حافظ على الأرقام والتواريخ كما هي. لو الصورة غير واضحة أو فيها أجزاء غير مقروءة اكتب [غير مقروء] مكانها.";

  const t0 = Date.now();
  const r = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${key}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: body.mime || "image/jpeg", data: body.image } }] }],
      }),
    },
  );
  if (!r.ok) return json({ error: "upstream", status: r.status }, 502);
  const j = await r.json();
  const text = (j.candidates?.[0]?.content?.parts || []).map((p: any) => p.text || "").join("");
  const unreadable = (text.match(/\[غير مقروء\]/g) || []).length;

  hits.set(device, { day: d, n: used + 1 });
  return json({
    text,
    model: MODEL,
    confidence: unreadable === 0 ? 0.95 : Math.max(0.3, 0.95 - unreadable * 0.15),
    unreadable_segments: unreadable,
    used: used + 1,
    limit: LIMIT,
    ms: Date.now() - t0,
  });
});

function json(o: unknown, status = 200) {
  return new Response(JSON.stringify(o), { status, headers: { ...CORS, "content-type": "application/json" } });
}
