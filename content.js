const { findTweetCards, extractTweet } = window.BF.extract;
const { blurCard, showNudge, injectBridgeAfter } = window.BF.ui;
const { desiredBand, crossCutting, shouldBlur, empathyText, isPolitical } =
  window.BF.rating;
const { getProfile, logEvent } = window.BF.store;

let lastNudge = 0;
let injectEvery = 5;
let seen = new WeakSet();
let counter = 0;

const io = new IntersectionObserver(onIntersect, {
  root: null,
  threshold: 0.6,
});
const mo = new MutationObserver(() => attach());
attach();
mo.observe(document.body, { childList: true, subtree: true });

function attach() {
  findTweetCards().forEach((card) => {
    if (!seen.has(card)) {
      seen.add(card);
      io.observe(card);
    }
  });
}

async function onIntersect(entries) {
  const profile = await getProfile();
  for (const e of entries)
    if (e.isIntersecting) {
      const card = e.target;
      const { text, bio } = extractTweet(card);
      if (!text) continue;

      const rating = await chrome.runtime.sendMessage({
        type: "RATE",
        text,
        bio,
        profile: { self_placement: profile.UI, in_party: profile.party },
      });

      if (shouldBlur(rating)) {
        blurCard(card);
        await logEvent({ type: "blur_show" });
      }

      if (
        crossCutting(rating.ideology, profile.UI) &&
        Date.now() - lastNudge > 60000
      ) {
        showNudge(card, empathyText());
        await logEvent({ type: "nudge_show" });
        lastNudge = Date.now();
      }

      if (isPolitical(rating)) {
        counter++;
        if (counter % injectEvery === 0) {
          const band = desiredBand(profile.UI, profile.R);
          const item = await pickCatalogItem(band, rating.topics?.[0]);
          if (item) {
            injectBridgeAfter(card, item);
            await logEvent({ type: "inject", band, item: item.id });
          }
        }
      }
    }
}

async function pickCatalogItem(band, topic) {
  try {
    const res = await fetch(chrome.runtime.getURL("data/catalog.json"));
    const arr = await res.json();
    const pool = arr.filter(
      (x) =>
        (topic ? x.topic === topic : true) &&
        x.tone === "civil" &&
        x.ideology >= Math.min(band.min, band.max) &&
        x.ideology <= Math.max(band.min, band.max)
    );
    return pool[Math.floor(Math.random() * pool.length)] || null;
  } catch {
    return null;
  }
}
