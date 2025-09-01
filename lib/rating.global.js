(function () {
  function desiredBand(UI, R) {
    // R ∈ [0,1] (higher = more rigid → smaller steps)
    const step = R >= 0.6 ? 1 : R >= 0.3 ? 2 : 3;
    const dir = UI > 0 ? -1 : UI < 0 ? +1 : 0;
    return { min: UI + dir * step, max: UI + dir * step };
  }

  function crossCutting(postIdeol, UI) {
    return (
      Math.sign(postIdeol) !== Math.sign(UI) && Math.abs(postIdeol - UI) >= 3
    );
  }

  function shouldBlur(r) {
    return r && (r.tone === "hostile" || (r.bait_score || 0) >= 0.8);
  }

  function empathyText() {
    const opts = [
      "what life experience could make this reasonable?",
      "name one part you partly agree with",
      "would you say this the same way to a friend?",
    ];
    return opts[Math.floor(Math.random() * opts.length)];
  }

  function isPolitical(r) {
    return !!(r && r.topics && r.topics[0] !== "nonpolitical");
  }

  window.BF = window.BF || {};
  window.BF.rating = {
    desiredBand,
    crossCutting,
    shouldBlur,
    empathyText,
    isPolitical,
  };
})();
