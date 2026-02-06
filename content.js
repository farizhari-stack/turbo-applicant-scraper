// content.js
console.log("Applicant Scraper Loaded (v7 - Turbo Mode)");

// --- Helpers ---
function cleanText(text) {
  return text ? text.replace(/\s+/g, ' ').trim() : "";
}

// Global scope
let selectedRoot = document.body;
let currentData = {};

// --- EXTRACTORS (Auto Logic) ---
const EXTRACTORS = {
  "Nama": (root = document) => {
    const xpath = ".//*[contains(text(), 'tahun')]";
    const snap = document.evaluate(xpath, root, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
    for (let i = 0; i < snap.snapshotLength; i++) {
      const el = snap.snapshotItem(i);
      if (el.innerText.match(/^\d{1,2}\s+tahun/i)) {
        let container = el.closest('div') || el.parentElement;
        if (!container) continue;
        if (container.tagName === 'SPAN' || (container.innerText.length < 20 && container.parentElement)) {
          container = container.parentElement;
        }
        let sibling = container.previousElementSibling;
        while (sibling) {
          const text = cleanText(sibling.innerText);
          if (text && text.length > 2 && text.length < 50 && !["Status", "Profil", "Resume"].includes(text)) {
            return text;
          }
          sibling = sibling.previousElementSibling;
        }
        if (container.parentElement) {
          let parentSibling = container.parentElement.previousElementSibling;
          if (parentSibling) return cleanText(parentSibling.innerText);
        }
      }
    }
    const headers = Array.from(root.querySelectorAll('h1, h2, h3'));
    headers.sort((a, b) => parseFloat(window.getComputedStyle(b).fontSize) - parseFloat(window.getComputedStyle(a).fontSize));
    for (let h of headers) {
      const t = cleanText(h.innerText);
      if (t && !["Kandidat", "Chat Kandidat"].includes(t)) return t;
    }
    return "";
  },
  "Kontak": (root = document) => {
    const res = { NoHp: "", Email: "" };
    const textContent = root.innerText || document.body.innerText;
    const phoneMatch = textContent.match(/(?:\+62|62|0)8[0-9\-\s]{8,14}/);
    if (phoneMatch) res.NoHp = cleanText(phoneMatch[0]);
    const emailMatch = textContent.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
    if (emailMatch) res.Email = cleanText(emailMatch[0]);
    return res;
  },
  "Usia": (root = document) => {
    const textContent = root.innerText || document.body.innerText;
    const match = textContent.match(/(\d{1,2})\s*tahun/i);
    return match ? match[0] : "";
  }
};

function extractExperience(root = document) {
  const experiences = [];
  const headers = Array.from(root.querySelectorAll('*'));
  const expHeader = headers.find(el => cleanText(el.innerText) === "Pengalaman Kerja" && el.tagName !== 'SCRIPT');
  if (expHeader) {
    let listContainer = expHeader.nextElementSibling;
    if (!listContainer || listContainer.offsetHeight === 0) {
      if (expHeader.parentElement) listContainer = expHeader.parentElement.nextElementSibling;
    }
    if (listContainer) {
      const cards = Array.from(listContainer.children);
      for (let card of cards) {
        if (experiences.length >= 5) break;
        const text = card.innerText;
        const lines = text.split('\n').map(l => l.trim()).filter(l => l);
        if (lines.length === 0) continue;
        const dateRegex = /([A-Za-z]{3}['’]?\d{2,4}\s*-\s*(?:[A-Za-z]{3}['’]?\d{2,4}|Present|Sekarang))/;
        const dateMatch = text.match(dateRegex);
        let date = dateMatch ? dateMatch[0] : "";
        let titleParts = [];
        for (let line of lines) {
          if (line.includes(date)) continue;
          if (line.match(/^\d+\s*tahun/)) continue;
          if (line.length < 2) continue;
          titleParts.push(line);
          if (titleParts.length >= 2) break;
        }
        let fullTitle = titleParts.join(" - ");
        if (fullTitle || date) experiences.push({ title: fullTitle, date: date });
      }
    }
  }
  return experiences;
}

// --- SCROLLING ---
async function autoScrollData() {
  return new Promise((resolve) => {
    let scroller = selectedRoot;
    if (scroller === document.body) {
      const xpath = "//*[contains(text(), 'Pengalaman Kerja')]";
      const snap = document.evaluate(xpath, document, null, XPathResult.ORDERED_NODE_SNAPSHOT_TYPE, null);
      let foundModal = false;
      for (let i = 0; i < snap.snapshotLength; i++) {
        let el = snap.snapshotItem(i);
        let parent = el.parentElement;
        while (parent && parent !== document.body) {
          const style = window.getComputedStyle(parent);
          if ((style.overflowY === 'auto' || style.overflowY === 'scroll') && parent.scrollHeight > parent.clientHeight) {
            scroller = parent;
            foundModal = true;
            break;
          }
          parent = parent.parentElement;
        }
        if (foundModal) break;
      }
    }

    let currentPos = 0;
    const maxScroll = scroller.scrollHeight;
    const step = 200;
    const interval = setInterval(() => {
      currentPos += step;
      scroller.scrollTop = currentPos;
      if (currentPos >= maxScroll) {
        clearInterval(interval);
        setTimeout(() => {
          scroller.scrollTop = 0;
          setTimeout(resolve, 800);
        }, 1000);
      }
    }, 200);
  });
}

function extractAll() {
  const data = {};
  const root = selectedRoot === document.body ? document : selectedRoot;
  data["Nama"] = EXTRACTORS["Nama"](root);
  data["Usia"] = EXTRACTORS["Usia"](root);
  const contact = EXTRACTORS["Kontak"](root);
  data["NoHp"] = contact.NoHp;
  data["Email"] = contact.Email;
  const exps = extractExperience(root);
  for (let i = 1; i <= 5; i++) {
    const item = exps[i - 1];
    data[`Pengalaman${i}`] = item ? item.title : "";
    data[`Tanggal${i}`] = item ? item.date : "";
  }
  return data;
}

// --- INSPECTOR UTILS ---
let inspectorMode = null;
let targetFieldId = null;
let hoveredElement = null;

// --- TURBO MODE VARIABLES ---
let turboSequence = [
  { id: 'Nama', label: 'NAMA' },
  { id: 'NoHp', label: 'NO HP' },
  { id: 'Usia', label: 'USIA' },
  { id: 'Email', label: 'EMAIL' },
  { id: 'Pengalaman1', label: 'PENGALAMAN 1 (Judul)' },
  { id: 'Tanggal1', label: 'TANGGAL 1' },
  { id: 'Pengalaman2', label: 'PENGALAMAN 2 (Judul)' },
  { id: 'Tanggal2', label: 'TANGGAL 2' },
  { id: 'Pengalaman3', label: 'PENGALAMAN 3 (Judul)' },
  { id: 'Tanggal3', label: 'TANGGAL 3' }
];
let turboIndex = 0;

function createTurboBanner() {
  if (document.getElementById('scr-turbo-banner')) return;
  const div = document.createElement('div');
  div.id = 'scr-turbo-banner';
  div.style.cssText = `
        position: fixed; top: 20px; left: 50%; transform: translateX(-50%);
        background: rgba(0,0,0,0.85); color: white; padding: 10px 20px;
        border-radius: 30px; z-index: 2147483647; display: none;
        align-items: center; gap: 15px; font-family: sans-serif;
        box-shadow: 0 5px 20px rgba(0,0,0,0.5); pointer-events: auto;
    `;
  div.innerHTML = `
        <div style="text-align:center">
            <div style="font-size:10px; color:#aaa;">SUGESTI KLIK:</div>
            <div id="scr-turbo-text" style="font-size:18px; font-weight:bold; color:#facc15;">NAMA</div>
        </div>
        <div style="height:30px; width:1px; background:#555;"></div>
        <button id="scr-turbo-skip" style="background:#ef4444; border:none; color:white; padding:5px 12px; border-radius:15px; cursor:pointer; font-weight:bold;">SKIP (Klik Kanan)</button>
        <button id="scr-turbo-exit" style="background:transparent; border:1px solid #777; color:#ccc; padding:5px 10px; border-radius:15px; cursor:pointer;">Exit</button>
    `;
  document.body.appendChild(div);

  document.getElementById('scr-turbo-skip').onclick = (e) => {
    e.stopPropagation();
    nextTurboField(); // Skip
  };
  document.getElementById('scr-turbo-exit').onclick = () => stopTurboMode();
}

function startTurboMode() {
  turboIndex = 0;
  inspectorMode = 'TURBO';
  document.body.style.cursor = "crosshair";

  createTurboBanner();
  const banner = document.getElementById('scr-turbo-banner');
  banner.style.top = '20px'; // Reset pos
  banner.style.display = 'flex';

  // Ensure form is open so user sees progress
  document.getElementById('scr-form-container').style.display = 'block';

  updateTurboLayout();

  document.addEventListener('mouseover', inspectorHover);
  document.addEventListener('click', inspectorClick, true);
  document.addEventListener('contextmenu', inspectorRightClick, true);
}

function stopTurboMode() {
  inspectorMode = null;
  document.body.style.cursor = "";
  document.getElementById('scr-turbo-banner').style.display = 'none';

  if (hoveredElement) {
    hoveredElement.style.outline = "";
    hoveredElement = null;
  }

  document.removeEventListener('mouseover', inspectorHover);
  document.removeEventListener('click', inspectorClick, true);
  document.removeEventListener('contextmenu', inspectorRightClick, true);

  // Flash form success
  document.getElementById('scr-status').innerText = "⚡ Turbo Selesai. Cek Data.";
}

function updateTurboLayout() {
  if (turboIndex >= turboSequence.length) {
    stopTurboMode();
    return;
  }
  const item = turboSequence[turboIndex];
  document.getElementById('scr-turbo-text').innerText = item.label;

  // Highlight input in form
  const inputs = document.querySelectorAll('#scr-form-container input');
  inputs.forEach(i => i.style.background = "#374151"); // Reset
  const activeInput = document.getElementById(`inp-${item.id}`);
  if (activeInput) {
    activeInput.style.background = "#1e3a8a"; // Active Blue
    activeInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
}

function nextTurboField() {
  turboIndex++;
  updateTurboLayout();
}

// --- SHARED INSPECTOR HANDLERS ---
function inspectorHover(e) {
  if (!inspectorMode) return;
  // Ignore UI Elements
  if (e.target.closest && (e.target.closest('[id^="scr-"]'))) return;

  if (hoveredElement && hoveredElement !== e.target) {
    hoveredElement.style.outline = "";
  }
  hoveredElement = e.target;
  // Turbo uses Gold, others Blue/Red
  const color = inspectorMode === 'TURBO' ? "#facc15" : (inspectorMode === 'AREA' ? "#ef4444" : "#3b82f6");
  hoveredElement.style.outline = `3px solid ${color}`;
  e.stopPropagation();
}

function inspectorClick(e) {
  if (!inspectorMode) return;
  if (e.target.closest && (e.target.closest('[id^="scr-"]'))) return; // Allow clicking UI

  e.preventDefault();
  e.stopPropagation();

  if (inspectorMode === 'AREA') {
    selectedRoot = e.target;
    document.getElementById('scr-status').innerText = "✅ Area Terkunci.";
    selectedRoot.style.outline = "4px solid #10b981";
    setTimeout(() => { selectedRoot.style.outline = ""; }, 1000);
    disableInspector();

  } else if (inspectorMode === 'FIELD' && targetFieldId) {
    let text = cleanText(e.target.innerText);
    const input = document.getElementById(targetFieldId);
    if (input) {
      input.value = text;
      input.style.borderColor = "#10b981";
      setTimeout(() => input.style.borderColor = "#4b5563", 1000);
    }
    disableInspector();

  } else if (inspectorMode === 'TURBO') {
    // TURBO LOGIC
    let text = cleanText(e.target.innerText);
    const item = turboSequence[turboIndex];
    const input = document.getElementById(`inp-${item.id}`);
    if (input) {
      input.value = text;
      // Visual feedback
      const rect = e.target.getBoundingClientRect();
      createClickFeedback(rect.left, rect.top);
    }
    nextTurboField();
  }
}

function inspectorRightClick(e) {
  if (inspectorMode === 'TURBO') {
    e.preventDefault(); // Block context menu
    nextTurboField(); // Skip
  }
}

function createClickFeedback(x, y) {
  const d = document.createElement('div');
  d.style.cssText = `position:fixed; left:${x}px; top:${y}px; width:20px; height:20px; background:#4ade80; border-radius:50%; pointer-events:none; z-index:999999; animation: pop 0.5s ease-out forwards;`;
  document.body.appendChild(d);

  // Add style for animation if not exists
  if (!document.getElementById('anim-style')) {
    const s = document.createElement('style');
    s.id = 'anim-style';
    s.innerHTML = `@keyframes pop { 0%{transform:scale(0); opacity:1} 100%{transform:scale(2); opacity:0} }`;
    document.head.appendChild(s);
  }
  setTimeout(() => d.remove(), 500);
}

// --- STANDARD UI RENDER ---
function renderForm(data) {
  const fields = [
    { id: "Nama", label: "Nama" },
    { id: "NoHp", label: "No Hp" },
    { id: "Email", label: "Email" },
    { id: "Usia", label: "Usia" },
    { id: "Pengalaman1", label: "Exp 1" }, { id: "Tanggal1", label: "Date 1" },
    { id: "Pengalaman2", label: "Exp 2" }, { id: "Tanggal2", label: "Date 2" },
    { id: "Pengalaman3", label: "Exp 3" }, { id: "Tanggal3", label: "Date 3" }
  ];

  let html = `<div style="max-height:300px; overflow-y:auto; margin-bottom:10px; padding-right:5px;">`;

  fields.forEach(f => {
    const val = data[f.id] || "";
    html += `
        <div style="display:flex; align-items:center; margin-bottom:5px;">
            <label style="width:60px; font-size:11px; color:#9ca3af;">${f.label}</label>
            <input id="inp-${f.id}" value="${val.replace(/"/g, '&quot;')}" style="flex:1; background:#374151; border:1px solid #4b5563; color:white; font-size:11px; padding:4px; border-radius:4px; margin-right:4px;">
            <button id="btn-pick-${f.id}" title="Pilih Satu" style="background:#4b5563; border:none; color:white; cursor:pointer; padding:4px 8px; border-radius:4px;">🎯</button>
        </div>`;
  });
  html += `</div>`;

  const container = document.getElementById('scr-form-container');
  container.innerHTML = html;

  fields.forEach(f => {
    document.getElementById(`btn-pick-${f.id}`).onclick = () => {
      // If Turbo running, stop it first
      if (inspectorMode === 'TURBO') stopTurboMode();
      enableInspector('FIELD', `inp-${f.id}`);
    };
  });
}

function getFormData() {
  const inputs = document.querySelectorAll('#scr-form-container input');
  const newData = {};
  inputs.forEach(inp => {
    const field = inp.id.replace('inp-', '');
    newData[field] = inp.value;
  });
  return { ...currentData, ...newData };
}

// --- UI HELPERS ---
function enableInspector(mode, fieldId = null) {
  inspectorMode = mode;
  targetFieldId = fieldId;
  document.body.style.cursor = "crosshair";

  if (mode === 'AREA') {
    document.getElementById('scr-pick-area').style.background = "#ef4444";
    document.getElementById('scr-pick-area').innerText = "Batal";
  }
  document.addEventListener('mouseover', inspectorHover);
  document.addEventListener('click', inspectorClick, true);
}

function disableInspector() {
  inspectorMode = null;
  document.body.style.cursor = "";
  document.getElementById('scr-pick-area').style.background = "#4b5563";
  document.getElementById('scr-pick-area').innerText = "🎯 Area";
  if (hoveredElement) { hoveredElement.style.outline = ""; hoveredElement = null; }
  document.removeEventListener('mouseover', inspectorHover);
  document.removeEventListener('click', inspectorClick, true);
}

// --- MAIN UI CREATE ---
function createOverlay() {
  const id = 'scraper-ui-v7';
  if (document.getElementById(id)) return;

  const div = document.createElement('div');
  div.id = id;
  div.style.cssText = `position:fixed; bottom:20px; right:20px; z-index:2147483647; background:#1f2937; color:white; padding:16px; border-radius:12px; width:340px; font-family:'Segoe UI', sans-serif; box-shadow:0 10px 40px rgba(0,0,0,0.6); border:1px solid #374151; font-size:12px;`;
  div.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
           <h3 style="margin:0; font-size:16px; font-weight:600;">🤖 Scraper Ultimate</h3>
           <div id="scr-count" style="background:#3b82f6; padding:2px 8px; border-radius:10px; font-size:11px;">0 Data</div>
        </div>
        
        <div id="scr-status" style="color:#d1d5db; margin-bottom:8px;">Siap.</div>
        
        <div style="display:flex; gap:5px; margin-bottom:8px;">
            <button id="scr-pick-area" style="flex:1; background:#4b5563; border:none; color:white; padding:8px; border-radius:6px; cursor:pointer;">🎯 Area</button>
            <button id="scr-toggle-edit" style="flex:1; background:#f59e0b; border:none; color:white; padding:8px; border-radius:6px; cursor:pointer;">✏️ Edit</button>
            <button id="scr-turbo" style="flex:1; background:#8b5cf6; border:none; color:white; padding:8px; border-radius:6px; cursor:pointer; font-weight:bold;">⚡ Turbo</button>
        </div>

        <button id="scr-scan" style="width:100%; background:#10b981; border:none; color:white; padding:10px; border-radius:6px; cursor:pointer; font-weight:bold; font-size:14px; margin-bottom:8px;">▶ AUTO SCAN</button>

        <div id="scr-form-container" style="display:none; border-top:1px solid #374151; padding-top:10px;"></div>
        
        <div id="scr-form-actions" style="display:none; gap:8px; margin-bottom:8px;">
            <button id="scr-save" style="flex:2; background:#10b981; border:none; color:white; padding:8px; border-radius:6px; cursor:pointer;">💾 Simpan</button>
            <button id="scr-cancel-edit" style="flex:1; background:#ef4444; border:none; color:white; padding:8px; border-radius:6px; cursor:pointer;">X</button>
        </div>
        
        <button id="scr-dl" style="width:100%; background:#2563eb; border:none; color:white; padding:8px; border-radius:6px; cursor:pointer;">Unduh CSV</button>
    `;
  document.body.appendChild(div);

  // Listeners
  document.getElementById('scr-pick-area').onclick = () => {
    if (inspectorMode === 'AREA') disableInspector();
    else enableInspector('AREA');
  };

  const formContainer = document.getElementById('scr-form-container');
  const formActions = document.getElementById('scr-form-actions');
  const scanBtn = document.getElementById('scr-scan');

  document.getElementById('scr-toggle-edit').onclick = () => {
    formContainer.style.display = 'block';
    formActions.style.display = 'flex';
    scanBtn.style.display = 'none';
    renderForm(currentData);
  };

  document.getElementById('scr-turbo').onclick = () => {
    // Ensure form is open
    document.getElementById('scr-toggle-edit').click();
    startTurboMode();
  };

  document.getElementById('scr-cancel-edit').onclick = () => {
    formContainer.style.display = 'none';
    formActions.style.display = 'none';
    scanBtn.style.display = 'block';
    if (inspectorMode) stopTurboMode(); // Also stops inspector
  };

  document.getElementById('scr-scan').onclick = async () => {
    const status = document.getElementById('scr-status');
    scanBtn.disabled = true;
    status.innerText = "⏳ Scrolling...";
    await autoScrollData();
    status.innerText = "🔍 Extracting...";
    currentData = extractAll();
    // Show result
    document.getElementById('scr-toggle-edit').click();
    status.innerText = "✅ Selesai. Cek & Simpan.";
    scanBtn.disabled = false;
  };

  document.getElementById('scr-save').onclick = async () => {
    const finalData = getFormData();
    if (finalData.Nama) {
      const store = await chrome.storage.local.get(['applicants']);
      const list = store.applicants || [];
      if (!list.some(x => x.Nama === finalData.Nama && x.NoHp === finalData.NoHp)) {
        list.push(finalData);
        await chrome.storage.local.set({ applicants: list });
        document.getElementById('scr-count').innerText = `${list.length} Data`;
        document.getElementById('scr-status').innerText = "✅ Tersimpan!";
        // Close
        document.getElementById('scr-cancel-edit').click();
        currentData = {};
      } else {
        if (confirm("Data kembar. Simpan lagi?")) {
          list.push(finalData);
          await chrome.storage.local.set({ applicants: list });
          document.getElementById('scr-count').innerText = `${list.length} Data`;
        }
      }
    } else {
      alert("Nama kosong!");
    }
  };

  document.getElementById('scr-dl').onclick = async () => {
    const store = await chrome.storage.local.get(['applicants']);
    const list = store.applicants || [];
    if (list.length === 0) return alert("Kosong.");

    const headers = ["Nama", "NoHp", "Usia", "Email", "Pengalaman1", "Tanggal1", "Pengalaman2", "Tanggal2", "Pengalaman3", "Tanggal3", "Pengalaman4", "Tanggal4", "Pengalaman5", "Tanggal5"];
    let csv = headers.join(",") + "\n";
    list.forEach(item => {
      const row = headers.map(h => {
        let v = item[h] || "";
        v = v.replace(/"/g, '""');
        return /[",\n]/.test(v) ? `"${v}"` : v;
      });
      csv += row.join(",") + "\n";
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pelamar_ultimate_${Date.now()}.csv`;
    a.click();

    if (confirm("Hapus data tersimpan?")) {
      chrome.storage.local.set({ applicants: [] });
      document.getElementById('scr-count').innerText = "0 Data";
    }
  };

  chrome.storage.local.get(['applicants']).then(res => {
    const c = res.applicants ? res.applicants.length : 0;
    document.getElementById('scr-count').innerText = `${c} Data`;
  });
}

setTimeout(createOverlay, 1500);
