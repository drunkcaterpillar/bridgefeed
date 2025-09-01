(function () {
  async function getProfile() {
    const st = await chrome.storage.local.get({ self: 0, party: "unknown" });
    // Start with a fixed rigidity; you can evolve it from behavior later
    const R = 0.6;
    return { UI: +st.self || 0, party: st.party || "unknown", R };
  }

  async function logEvent(ev) {
    const st = await chrome.storage.local.get({ logs: [] }); // default logs to []
    const logs = Array.isArray(st.logs) ? st.logs : []; // ensure logs is always an array
    logs.push({ ts: Date.now(), ...ev });
    await chrome.storage.local.set({ logs });
  }

  window.BF = window.BF || {};
  window.BF.store = { getProfile, logEvent };
})();
