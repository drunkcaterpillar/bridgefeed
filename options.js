const $ = (sel) => document.querySelector(sel);
$("#self").addEventListener(
  "input",
  (e) => ($("#selfv").textContent = e.target.value)
);

(async function init() {
  const st = await chrome.storage.sync.get({
    groqKey: "",
    model: "llama3-70b-8192",
    self: 0,
    party: "unknown",
    useGroq: true,
  });
  $("#apikey").value = st.groqKey;
  $("#model").value = st.model;
  $("#self").value = st.self;
  $("#selfv").textContent = st.self;
  $("#party").value = st.party;
  $("#useGroq").checked = st.useGroq;
})();

$("#save").onclick = async () => {
  await chrome.storage.sync.set({
    groqKey: $("#apikey").value.trim(),
    model: $("#model").value.trim(),
    self: +$("#self").value,
    party: $("#party").value,
    useGroq: $("#useGroq").checked,
  });
  $("#status").textContent = "Saved ✓";
  setTimeout(() => ($("#status").textContent = ""), 1200);
};
