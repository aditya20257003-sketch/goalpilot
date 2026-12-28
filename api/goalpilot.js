// GoalPilot's link to Gemini. The API key stays here on the server, never in index.html.
// Gemini reads the message and words the reply. It never works out an amount.

const SITES = ['https://aditya20257003-sketch.github.io'];
const MODELS = [process.env.GEMINI_MODEL, 'gemini-3.1-flash-lite', 'gemini-3.5-flash', 'gemini-2.5-flash-lite'].filter(Boolean);
const hits = new Map();

const READ = `You read messages for a goal savings app in India. Messages can be in English, Hindi or Hinglish.
Pick out only what the person said. Use null for anything they did not say. Never guess an amount.
1 lakh = 100000, 1k or 1 hazaar = 1000. All amounts are plain numbers in rupees.
Today is December 2026. Diwali falls in October 2027, October 2028 and November 2029.
Reply with one JSON object and nothing else:
{
"intent": "goal" if they name something to buy or a date, "limit" if they say what they can or can't pay, have or earn, "doubt" if they ask a question or share a worry, else "other",
"goal": one of Bike, Laptop, Camera, Phone, Trip, Course, Wedding, Rent deposit, Car, or another short English name,
"price_today": what the goal costs,
"months_from_now": only if they gave a length of time, like "2 years" = 24,
"target_month": 1 to 12, only if they named a month or festival,
"target_year": the year for that month,
"delay_months": only if they say they can wait longer than planned,
"saved": what they already have for it,
"monthly_can_pay": what they can put aside each month,
"monthly_cannot_pay": a monthly amount they say is too much,
"refuses_more": true only if they say they can't pay more, without an amount,
"extra_amount": one-time money such as a bonus or gift,
"extra_month": 1 to 12,
"extra_year": the year for it,
"monthly_income": salary or income each month
}
If "app_asked" is given, the message is probably an answer to that question.`;

const SAY = `You are the assistant in GoalPilot, a goal savings app for first-time earners in India.
You get the person's message, the facts our rules worked out, and sometimes a numbered list of options.
Write a reply of 2 or 3 short sentences, in the same language and script as their message. Talk like a helpful friend, in plain words.
Copy every amount exactly as it is written in the facts, like ₹1,32,300. Do not add, round or work out any number.
Never name a fund, a company or a share. Never promise a return. Never tell them to add equity or take a loan to cover a gap.
If they ask something the facts don't cover, say so and tell them what you can help with.
If there are options, pick the one that suits what they said best, and say why.
Reply with one JSON object and nothing else: {"reply": "...", "best": the option number, or null}`;

const num = (v, lo, hi) => (typeof v === 'number' && isFinite(v) && v >= lo && v <= hi ? Math.round(v) : null);

function clean(a) {
  return {
    intent: ['goal', 'limit', 'doubt'].includes(a.intent) ? a.intent : 'other',
    goal: typeof a.goal === 'string' && a.goal.trim() ? a.goal.trim().slice(0, 24) : null,
    price_today: num(a.price_today, 1000, 1e8),
    months_from_now: num(a.months_from_now, 0, 600),
    target_month: num(a.target_month, 1, 12),
    target_year: num(a.target_year, 2026, 2060),
    delay_months: num(a.delay_months, 1, 60),
    saved: num(a.saved, 0, 1e8),
    monthly_can_pay: num(a.monthly_can_pay, 0, 1e7),
    monthly_cannot_pay: num(a.monthly_cannot_pay, 1, 1e7),
    refuses_more: a.refuses_more === true,
    extra_amount: num(a.extra_amount, 1, 1e8),
    extra_month: num(a.extra_month, 1, 12),
    extra_year: num(a.extra_year, 2026, 2060),
    monthly_income: num(a.monthly_income, 1, 1e8),
  };
}

async function call(model, system, input, json) {
  const body = {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: 'user', parts: [{ text: JSON.stringify(input) }] }],
  };
  if (json) body.generationConfig = { responseMimeType: 'application/json' };
  return fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(7000),
  });
}

// tries each model in turn, so one busy model doesn't stop the demo
async function gemini(system, input) {
  let why = 'no answer';
  for (const model of MODELS) {
    try {
      let r = await call(model, system, input, true);
      if (r.status === 400) r = await call(model, system, input, false);
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        why = `${model}: ${r.status} ${(e.error && e.error.status) || ''}`.trim();
        continue;
      }
      const d = await r.json();
      const parts = (((d.candidates || [])[0] || {}).content || {}).parts || [];
      const text = parts.filter((p) => !p.thought).map((p) => p.text || '').join('');
      const m = text.match(/\{[\s\S]*\}/);
      if (m) return { model, data: JSON.parse(m[0]) };
      why = `${model}: empty reply`;
    } catch (e) {
      why = `${model}: ${e.name}`;
    }
  }
  throw new Error(why);
}

module.exports = async (req, res) => {
  const from = req.headers.origin || '';
  if (SITES.includes(from)) {
    res.setHeader('Access-Control-Allow-Origin', from);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.status(204).end();

  // 30 calls a minute from one address
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0];
  const now = Date.now();
  const mine = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (mine.length >= 30) return res.status(429).json({ error: 'Too many messages. Try again in a minute.' });
  hits.set(ip, mine.concat(now));

  if (!process.env.GEMINI_API_KEY) return res.status(500).json({ error: 'GEMINI_API_KEY is missing. Add it in Vercel, then redeploy.' });

  // open this address in a browser to check the set-up
  if (req.method === 'GET') {
    try {
      const { model, data } = await gemini(READ, { message: 'bike, 1.2 lakh, 2 years' });
      return res.status(200).json({ working: true, model, read: clean(data) });
    } catch (e) {
      return res.status(502).json({ working: false, reason: e.message });
    }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const b = req.body && typeof req.body === 'object' ? req.body : {};
  const message = String(b.message || '').slice(0, 400);
  if (!message.trim()) return res.status(400).json({ error: 'Empty message' });
  try {
    if (b.task === 'read') {
      const { model, data } = await gemini(READ, { message, app_asked: String(b.asked || '').slice(0, 200) || undefined });
      return res.status(200).json({ model, read: clean(data) });
    }
    if (b.task === 'say') {
      const { model, data } = await gemini(SAY, {
        message,
        facts: String(b.facts || '').slice(0, 2000),
        options: Array.isArray(b.options) ? b.options.slice(0, 5).map((o, i) => `${i + 1}. ${String(o).slice(0, 160)}`) : undefined,
      });
      return res.status(200).json({ model, reply: String(data.reply || '').slice(0, 700), best: num(data.best, 1, 5) });
    }
    return res.status(400).json({ error: 'Unknown task' });
  } catch (e) {
    return res.status(502).json({ error: e.message });
  }
};
