// simple in-memory ttl cache for ratings
const cache = new Map(); // key -> {ts, data}
const TTL_MS = 10 * 60 * 1000;

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "RATE") {
      const { text, bio, profile } = msg;
      const key = hash(text + "|" + (bio || ""));
      let hit = cache.get(key);
      if (hit && Date.now() - hit.ts < TTL_MS) return sendResponse(hit.data);

      // quick heuristic prefilter
      const heur = heuristic(text, bio, profile);
      const st = await chrome.storage.sync.get({
        useGroq: true,
        groqKey: "",
        model: "llama3-70b-8192",
      });

      let rated = heur;
      if (st.useGroq && st.groqKey && isPolitical(heur)) {
        try {
          rated = await groqRate(st.groqKey, st.model, text, bio, profile);
          rated = blend(heur, rated); // combine with heuristic for stability
        } catch (e) {
          // fall back silently
          rated = heur;
        }
      }
      cache.set(key, { ts: Date.now(), data: rated });
      sendResponse(rated);
    }
  })();
  return true; // async
});

// -------- helpers --------
function hash(s) {
  return (
    [...new TextEncoder().encode(s)].reduce((a, c) => (a << 5) - a + c, 0) >>> 0
  );
}

function heuristic(text, bio, profile) {
  const t = (text || "").toLowerCase();
  const political =
    /(election|immigration|abortion|tax|border|climate|woke|guns|bjp|congress|modi|trump|biden|israel|palestine|ukraine|lgbt|covid)/.test(
      t
    );
  let ideology = 0;
  if (/((maga|patriot|2a|antiwoke|deplorable))/.test(t)) ideology += 4;
  if (/((equity|climate justice|defund|workers united|abolish))/.test(t))
    ideology -= 4;
  const hostile =
    /(idiot|stupid|nazi|terrorist|traitor|kill|subhuman|garbage)/.test(t);
  const bait = /(retweet|like if|ratio|triggered|can’t believe)/.test(t);
  return {
    ideology: Math.max(-10, Math.min(10, ideology)),
    tone: hostile
      ? "hostile"
      : /(!!!|[A-Z]{4,})/.test(text)
      ? "heated"
      : "civil",
    bait_score: bait ? 0.8 : 0.1,
    topics: political ? ["politics"] : ["nonpolitical"],
    messenger_identity: "unknown",
    empathy_suitability: 0.6,
    confidence: 0.4,
  };
}

function isPolitical(r) {
  return r.topics[0] !== "nonpolitical" || Math.abs(r.ideology) >= 2;
}

async function groqRate(apiKey, model, text, bio, profile) {
  const sys = `
Return STRICT JSON only with keys:
ideology[-10..10], tone(civil|heated|hostile), bait_score[0..1],
topics[array], messenger_identity(ingroup|outgroup|unknown),
empathy_suitability[0..1], confidence[0..1].`;
  const user = `USER_PROFILE:\n${JSON.stringify(
    profile
  )}\n\nTWEET_TEXT:\n${text}\n\nAUTHOR_BIO:\n${bio || ""}`;

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: sys },
        { role: "user", content: user },
      ],
      temperature: 0,
      response_format: { type: "json_object" },
    }),
  });
  const data = await res.json();
  const out = JSON.parse(data.choices[0].message.content);
  // sanity clamp
  out.ideology = Math.max(-10, Math.min(10, out.ideology || 0));
  return out;
}

function blend(heur, llm) {
  const a = Math.max(0.3, Math.min(0.9, llm.confidence || 0.6));
  return {
    ideology: Math.round(a * llm.ideology + (1 - a) * heur.ideology),
    tone: llm.tone || heur.tone,
    bait_score: Math.max(heur.bait_score, llm.bait_score || 0),
    topics: llm.topics && llm.topics.length ? llm.topics : heur.topics,
    messenger_identity: llm.messenger_identity || heur.messenger_identity,
    empathy_suitability: llm.empathy_suitability ?? heur.empathy_suitability,
    confidence: Math.max(heur.confidence || 0, llm.confidence || 0.6),
  };
}
