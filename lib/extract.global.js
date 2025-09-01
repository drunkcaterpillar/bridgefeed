(function () {
  // Find tweet cards on X (Twitter). Primary selector is stable; we also fall back to tabindex selector.
  function findTweetCards(root = document) {
    const a = [...root.querySelectorAll('article[data-testid="tweet"]')];
    if (a.length) return a;
    // fallback selector in case data-testid shifts
    return [...root.querySelectorAll('article[tabindex="-1"]')].filter((el) =>
      el.querySelector("div[lang]")
    );
  }

  // Extract visible text and a tiny author context if available
  function extractTweet(card) {
    const text = [...card.querySelectorAll("div[lang]")]
      .map((n) => n.innerText)
      .join("\n")
      .trim();

    // best-effort small author bio/context (kept short – we do not send handles/PII)
    let bio = "";
    try {
      // Sometimes username block is outside the card; this is a heuristic
      const nameNode = document.querySelector(
        'div[data-testid="UserName"] span'
      );
      if (nameNode && nameNode.innerText)
        bio = nameNode.innerText.slice(0, 160);
    } catch {}
    return { text, bio };
  }

  window.BF = window.BF || {};
  window.BF.extract = { findTweetCards, extractTweet };
})();
