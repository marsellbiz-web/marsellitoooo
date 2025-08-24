const $ = sel => document.querySelector(sel);
const $year = $("#year");
const $drop = $("#drop");
const $file = $("#file");
const $fileInfo = $("#fileInfo");
const $text = $("#contractText");
const $btn = $("#analyzeBtn");
const $health = $("#healthBtn");
const $sample = $("#fillSampleBtn");
const $status = $("#status");
const $outCard = $("#resultCard");
const $out = $("#result");
const $copy = $("#copyBtn");
const $dl = $("#downloadBtn");
const $clear = $("#clearBtn");
const $toast = $("#toast");

let selectedFile = null;
$year.textContent = new Date().getFullYear().toString();

function toast(msg) {
  $toast.textContent = msg;
  $toast.classList.remove("hidden");
  setTimeout(()=> $toast.classList.add("hidden"), 1600);
}

function humanSize(bytes) {
  const u = ["B","KB","MB","GB"]; let i=0, b=bytes;
  while(b>=1024 && i<u.length-1){ b/=1024; i++; }
  return `${b.toFixed(1)} ${u[i]}`;
}

// Dropzone
$drop.addEventListener("click", ()=> $file.click());
$drop.addEventListener("keydown", (e)=> { if(e.key==='Enter' || e.key===' '){ e.preventDefault(); $file.click(); }});
["dragenter","dragover"].forEach(ev=> $drop.addEventListener(ev, e=>{ e.preventDefault(); $drop.style.background = "#eef1ff"; }));
["dragleave","drop"].forEach(ev=> $drop.addEventListener(ev, e=>{ e.preventDefault(); $drop.style.background = ""; }));
$drop.addEventListener("drop", e=> {
  const f = e.dataTransfer.files?.[0];
  if (f) onPickFile(f);
});
$file.addEventListener("change", e=> {
  const f = e.target.files?.[0];
  if (f) onPickFile(f);
});

function onPickFile(f){
  const okTypes = ["application/pdf","image/jpeg","image/png"];
  if(!okTypes.includes(f.type)) { alert("Obsługiwane: PDF, JPG, PNG."); return; }
  if(f.size > 10*1024*1024){ alert("Maksymalny rozmiar 10 MB."); return; }
  selectedFile = f;
  $fileInfo.textContent = `Wybrano: ${f.name} (${f.type}, ${humanSize(f.size)})`;
  $fileInfo.classList.remove("hidden");
}

$sample.addEventListener("click", () => {
  $text.value = `UMOWA NAJMU (fragment)

Strony: Wynajmujący i Najemca.
Czynsz: 3000 PLN płatny do 10. dnia miesiąca.
Kaucja: 3000 PLN.
Okres wypowiedzenia: 1 miesiąc.
Zakaz podnajmu bez zgody.
Kary umowne: 500 PLN/dzień opóźnienia w płatności.
Sąd właściwy: sąd miejsca siedziby Wynajmującego.`;
  $text.focus();
  toast("Wstawiono przykład");
});

$health.addEventListener("click", async ()=>{
  try {
    const r = await fetch("/.netlify/functions/health");
    const t = await r.text();
    toast(`Health: ${r.status} ${t}`);
  } catch(e){
    toast("Brak funkcji (404) — deploy przez Git/CLI.");
  }
});

async function pdfToImages(file, maxPages = 3, scale = 1.4){
  if (!window["pdfjsLib"]) throw new Error("pdf.js nie załadował się.");
  const buf = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
  const pages = Math.min(pdf.numPages, maxPages);
  const images = [];
  for (let p = 1; p <= pages; p++){
    const page = await pdf.getPage(p);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    await page.render({ canvasContext: ctx, viewport }).promise;
    const dataUrl = canvas.toDataURL("image/jpeg", 0.85);
    images.push(dataUrl);
  }
  return images;
}

$btn.addEventListener("click", async ()=>{
  const text = $text.value.trim();

  if(!text && !selectedFile){ alert("Wklej treść umowy lub wgraj plik."); return; }

  $btn.disabled = true;
  $status.textContent = "Analizuję…";
  $out.textContent = "";
  $outCard.classList.remove("hidden");

  try {
    let payload = {};
    if (selectedFile) {
      if (selectedFile.type === "application/pdf"){
        const imgs = await pdfToImages(selectedFile, 4, 1.5);
        if (!imgs.length) throw new Error("Nie udało się przetworzyć PDF.");
        payload = { images: imgs };
      } else {
        const arr = await selectedFile.arrayBuffer();
        const b64 = btoa(String.fromCharCode(...new Uint8Array(arr)));
        payload = { images: [`data:${selectedFile.type};base64,${b64}`] };
      }
    } else {
      payload = { text };
    }

    const res = await fetch("/.netlify/functions/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Błąd (${res.status}): ${t}`);
    }
    const data = await res.json();
    $out.textContent = data.markdown || data.text || "Brak danych.";
    $status.textContent = "Gotowe ✅";
  } catch (e) {
    console.error(e);
    $status.textContent = "Błąd ❌";
    alert(e.message || "Nie udało się przeprowadzić analizy.");
  } finally {
    $btn.disabled = false;
  }
});

$copy.addEventListener("click", async ()=>{
  try {
    await navigator.clipboard.writeText($out.textContent);
    toast("Skopiowano");
  } catch {}
});

$dl.addEventListener("click", ()=>{
  const blob = new Blob([$out.textContent], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "raport-analizy.txt";
  a.click();
  URL.revokeObjectURL(url);
});

$clear.addEventListener("click", ()=>{
  $text.value = "";
  selectedFile = null;
  $file.value = "";
  $fileInfo.classList.add("hidden");
  $out.textContent = "";
  $status.textContent = "";
  toast("Wyczyszczono");
});
