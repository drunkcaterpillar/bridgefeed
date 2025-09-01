document.getElementById("export").onclick = async () => {
  const st = await chrome.storage.local.get({ logs: [] });
  const blob = new Blob([JSON.stringify(st.logs, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "bridgefeed-logs.json";
  a.click();
  document.getElementById(
    "msg"
  ).textContent = `Exported ${st.logs.length} events`;
};
