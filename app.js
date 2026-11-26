const $ = (id) => document.getElementById(id);
const fileInput = $("htmlFile");
const questionBox = $("question");
const choicesBox = $("choices");
const statusBox = $("status");
const resultBox = $("result");
const askButton = $("askButton");

fileInput.addEventListener("change", async () => {
  const file = fileInput.files && fileInput.files[0];
  if (!file) return;
  if (!/\.html?$/i.test(file.name) && file.type !== "text/html") {
    $("fileStatus").textContent = "Pilih file .html atau .htm.";
    return;
  }
  if (file.size > 3 * 1024 * 1024) {
    $("fileStatus").textContent = "Ukuran file maksimal 3 MB.";
    fileInput.value = "";
    return;
  }
  try {
    const html = await file.text();
    const doc = new DOMParser().parseFromString(html, "text/html");
    doc.querySelectorAll("script,style,noscript,iframe,svg").forEach(node => node.remove());
    const extracted = (doc.body?.innerText || doc.documentElement.innerText || "")
      .replace(/\u00a0/g, " ")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    questionBox.value = extracted.slice(0, 18000);
    $("fileStatus").textContent = `Teks dari ${file.name} berhasil dibaca. Salin/pilih satu soal beserta opsinya ke kolom di bawah.`;
    statusBox.textContent = "";
  } catch (e) {
    $("fileStatus").textContent = "File tidak dapat dibaca. Coba file HTML lain.";
  }
});

askButton.addEventListener("click", async () => {
  const question = questionBox.value.trim();
  const choices = choicesBox.value.trim();
  const base = (window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");
  if (!question) { statusBox.textContent = "Masukkan atau pilih satu pertanyaan."; return; }
  if (!base || base.includes("GANTI-DENGAN-URL")) {
    statusBox.textContent = "Alamat backend belum diatur di config.js.";
    return;
  }
  askButton.disabled = true;
  statusBox.textContent = "Sedang menganalisis...";
  resultBox.classList.remove("muted");
  resultBox.textContent = "";
  try {
    const response = await fetch(`${base}/api/solve`, {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({question, choices})
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || `Server error ${response.status}`);
    resultBox.textContent = data.answer || "Tidak ada jawaban dari AI.";
    statusBox.textContent = "Analisis selesai.";
  } catch (error) {
    statusBox.textContent = "Tidak dapat terhubung ke AI.";
    resultBox.textContent = error.message;
  } finally {
    askButton.disabled = false;
  }
});