(function () {
  function blurCard(card) {
    if (card.dataset.bfBlur) return;
    card.dataset.bfBlur = "1";
    card.style.filter = "blur(5px)";
    card.style.position = card.style.position || "relative";

    const btn = document.createElement("button");
    btn.textContent = "reveal";
    btn.className = "bf-reveal";
    btn.type = "button";
    btn.onclick = (e) => {
      e.stopPropagation();
      card.style.filter = "";
      delete card.dataset.bfBlur;
      btn.remove();
      document.dispatchEvent(
        new CustomEvent("bf_log", { detail: { type: "blur_reveal" } })
      );
    };
    card.appendChild(btn);
  }

  function showNudge(card, text) {
    if (card.dataset.bfNudge) return;
    const chip = document.createElement("div");
    chip.className = "bf-chip";
    chip.textContent = text;
    card.style.position = card.style.position || "relative";
    card.appendChild(chip);
    card.dataset.bfNudge = "1";
    setTimeout(() => {
      chip.remove();
      delete card.dataset.bfNudge;
    }, 6000);
  }

  function injectBridgeAfter(card, item) {
    const wrap = document.createElement("div");
    wrap.className = "bf-bridge";
    wrap.innerHTML = `
      <div class="bf-bridge-title">perspective to consider</div>
      <div class="bf-bridge-body">
        <a href="${
          item.url
        }" target="_blank" rel="noreferrer noopener">${escapeHtml(
      item.title || ""
    )}</a>
        <p>${escapeHtml(item.summary || "")}</p>
        <small>${escapeHtml(item.topic || "")} · ${escapeHtml(
      item.tone || "civil"
    )}</small>
      </div>`;
    card.parentNode.insertBefore(wrap, card.nextSibling);
  }

  function escapeHtml(s) {
    return String(s).replace(
      /[&<>"']/g,
      (m) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[m])
    );
  }

  window.BF = window.BF || {};
  window.BF.ui = { blurCard, showNudge, injectBridgeAfter };
})();
