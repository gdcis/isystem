import { store } from '../config.js';
import { postGAS } from '../api.js';
import { showAlert, isSampleMarkedMissingInQC, downloadCSVFile, printHTMLDocument } from '../utils.js';

let selectedPosReg = null;
let html5QrPos = null;
let cameraPosActive = false;

export function getTemplate() {
  return `
    <section id="tab-pos-sampel" class="tab-panel hidden space-y-4">
      <div class="bg-white rounded-2xl shadow-sm p-5 max-w-xl mx-auto space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="font-bold text-base text-slate-800">Pos Pengumpulan Sampel</h2>
          <span id="badgePosAktif" class="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-extrabold text-xs">POS</span>
        </div>

        <div>
          <div id="readerPos" class="w-full rounded-xl overflow-hidden border bg-black"></div>
          <div class="flex justify-end mt-1.5">
            <button type="button" id="btnToggleCamPos" class="text-xs text-amber-700 font-semibold hover:underline">Aktifkan / Matikan Kamera</button>
          </div>
        </div>

        <form id="posSampelForm" class="space-y-3">
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Jenis Sampel Pos</label>
            <select id="posJenisSampel" class="w-full border rounded-xl px-3 py-2.5 text-sm font-bold bg-slate-50"></select>
          </div>
          <div class="relative">
            <label class="block text-xs font-bold text-slate-600 mb-1">Cari Nama / NIK / Nomor / ID Reg atau Scan Barcode</label>
            <input type="text" id="posKodeInput" required placeholder="Ketik Nama atau Scan NIK / Nomor / ID Reg..." autocomplete="off"
              class="w-full border-2 border-amber-500 rounded-xl px-4 py-3 text-base font-mono focus:outline-none">
            <div id="posSearchDropdown" class="hidden mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y z-20"></div>
          </div>
          <div id="posSelectedCard" class="hidden bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs space-y-1"></div>
          <div>
            <label class="block text-xs font-semibold text-slate-500 mb-1">Status Sampel</label>
            <select id="posStatusSampel" class="w-full border rounded-xl px-3 py-2 text-sm">
              <option value="TERKOLEK">TERKOLEK (Diterima di Pos)</option>
              <option value="TIDAK DIKOLEK">TIDAK DIKOLEK / SUDAH DI TEMPAT LAIN</option>
            </select>
          </div>
          <div id="posSusulanWrapper" class="hidden bg-rose-50 border border-rose-300 rounded-xl p-3 text-xs space-y-1.5">
            <label class="flex items-start gap-2 cursor-pointer font-bold text-rose-900">
              <input type="checkbox" id="posForceSusulan" class="mt-0.5 w-4 h-4 accent-rose-600">
              <span>Mode Input Susulan (Peserta sudah di-QC Admin) — otomatis menghapus tag minus dari NOTE_ QC.</span>
            </label>
          </div>
          <button type="submit" class="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold py-3 rounded-xl shadow">
            Catat Sampel Diterima
          </button>
        </form>
      </div>

      <!-- ANTREAN BELUM INPUT DI POS INI -->
      <div class="bg-white rounded-2xl shadow-sm p-4 max-w-4xl mx-auto border border-blue-200 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <div class="flex items-center gap-2">
              <h3 class="font-bold text-sm text-slate-900">Wajib Ambil & Belum Input di Pos <span id="lblPosPendingName" class="text-amber-700">-</span></h3>
              <span id="badgePendingPosCount" class="px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">0 Peserta</span>
            </div>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="filterTglPendingPos" class="border rounded-lg px-2 py-1.5 text-xs font-semibold bg-slate-50">
              <option value="TODAY">Hari Ini</option>
              <option value="ALL">Semua Tanggal</option>
            </select>
            <button type="button" id="btnExportPendingPos" class="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold">Export CSV</button>
            <button type="button" id="btnPrintPendingPos" class="bg-slate-800 hover:bg-slate-900 text-white px-2.5 py-1.5 rounded-lg text-xs font-bold">Cetak Daftar</button>
          </div>
        </div>
        <div class="overflow-x-auto max-h-72">
          <table class="w-full text-left text-xs border-collapse">
            <thead><tr class="bg-slate-100 text-slate-600"><th class="p-2">No / NIK</th><th class="p-2">Nama Peserta</th><th class="p-2">Paket & Lokasi</th><th class="p-2">Status QC</th><th class="p-2 text-right">Aksi</th></tr></thead>
            <tbody id="tbodyPendingPos" class="divide-y"></tbody>
          </table>
        </div>
      </div>

      <!-- LOG PENERIMAAN SAMPEL TERBARU -->
      <div class="bg-white rounded-2xl shadow-sm p-4 max-w-4xl mx-auto">
        <h3 class="font-bold text-sm mb-2">Log Penerimaan Sampel Terbaru</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead><tr class="bg-slate-100"><th class="p-2">Jam</th><th class="p-2">No</th><th class="p-2">Nama</th><th class="p-2">Sampel</th><th class="p-2">Status</th><th class="p-2">Petugas</th></tr></thead>
            <tbody id="tbodyLogSampel" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

export function init() {
  document.getElementById('posJenisSampel').addEventListener('change', () => { handlePosInputSearch(); renderPendingPosList(); });
  document.getElementById('posKodeInput').addEventListener('input', handlePosInputSearch);
  document.getElementById('posSampelForm').addEventListener('submit', submitPosSampelForm);
  document.getElementById('filterTglPendingPos').addEventListener('change', renderPendingPosList);
  document.getElementById('btnExportPendingPos').addEventListener('click', exportPendingPosCSV);
  document.getElementById('btnPrintPendingPos').addEventListener('click', printPendingPosList);

  document.getElementById('btnToggleCamPos').addEventListener('click', () => {
    if (cameraPosActive && html5QrPos) {
      html5QrPos.stop().then(() => { cameraPosActive = false; });
    } else {
      html5QrPos = new Html5Qrcode('readerPos');
      html5QrPos.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 150 } }, (txt) => {
        document.getElementById('posKodeInput').value = txt;
        handlePosInputSearch();
      }).then(() => { cameraPosActive = true; }).catch(() => alert('Kamera tidak tersedia.'));
    }
  });
}

export function render() {
  const { appState, currentUser } = store;
  if (!appState || !currentUser) return;

  const cols = appState.config.sampleColumns || [];
  const posSelect = document.getElementById('posJenisSampel');
  const prevVal = posSelect.value;
  posSelect.innerHTML = cols.map(c => `<option value="${c}">${c}</option>`).join('');

  if (currentUser.role === 'POS_SAMPEL' && currentUser.posSampel && currentUser.posSampel !== 'ALL') {
    posSelect.value = currentUser.posSampel;
    posSelect.disabled = true;
    document.getElementById('badgePosAktif').textContent = `POS: ${currentUser.posSampel}`;
  } else {
    if (prevVal && cols.includes(prevVal)) posSelect.value = prevVal;
    posSelect.disabled = false;
    document.getElementById('badgePosAktif').textContent = 'SEMUA POS';
  }

  document.getElementById('tbodyLogSampel').innerHTML = (appState.recentSampel || []).map(s => `
    <tr><td class="p-2 font-mono">${s.jam}</td><td class="p-2 font-mono">${s.nomor}</td><td class="p-2 font-semibold">${s.nama}</td>
    <td class="p-2 font-bold text-amber-700">${s.jenis}</td><td class="p-2">${s.status}</td><td class="p-2">${s.petugas}</td></tr>
  `).join('');

  renderPendingPosList();
}

function handlePosInputSearch() {
  const { appState } = store;
  const q = document.getElementById('posKodeInput').value.trim().toLowerCase();
  const dropdown = document.getElementById('posSearchDropdown');
  const card = document.getElementById('posSelectedCard');
  const jenisAktif = (document.getElementById('posJenisSampel').value || '').toUpperCase();
  selectedPosReg = null;

  if (!q || !appState || !appState.regList) {
    dropdown.classList.add('hidden');
    card.classList.add('hidden');
    return;
  }

  const exactReg = appState.regList.find(r =>
    String(r.id_scanreg).toLowerCase() === q || String(r.nik).toLowerCase() === q || String(r.nomor).toLowerCase() === q
  );
  if (exactReg) { selectParticipantForPos(exactReg); return; }

  const matches = appState.regList.filter(r =>
    String(r.nama).toLowerCase().includes(q) || String(r.nik).toLowerCase().includes(q) ||
    String(r.nomor).toLowerCase().includes(q) || String(r.id_scanreg).toLowerCase().includes(q)
  ).slice(0, 15);

  dropdown.classList.remove('hidden');
  if (matches.length === 0) {
    card.classList.add('hidden');
    dropdown.innerHTML = `<div class="p-3 text-center text-xs font-semibold text-rose-700 bg-rose-50">Peserta belum ditemukan di daftar ScanREG_.</div>`;
    return;
  }

  dropdown.innerHTML = matches.map(r => {
    const sudahAmbil = (r.collectedSamples || []).map(s => s.toUpperCase()).includes(jenisAktif);
    return `
      <button type="button" data-id-reg="${r.id_scanreg}" class="pos-pick-item w-full text-left p-2.5 hover:bg-amber-50 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold text-xs text-slate-900">${r.nama}</div>
          <div class="text-[11px] text-slate-500 font-mono">Reg: ${r.id_scanreg} | No.${r.nomor}</div>
        </div>
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${sudahAmbil ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'}">
          ${sudahAmbil ? '✓ Sudah ' + jenisAktif : 'Belum ' + jenisAktif}
        </span>
      </button>
    `;
  }).join('');

  dropdown.querySelectorAll('.pos-pick-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const found = appState.regList.find(x => String(x.id_scanreg) === btn.getAttribute('data-id-reg'));
      if (found) selectParticipantForPos(found);
    });
  });
}

function selectParticipantForPos(reg) {
  selectedPosReg = reg;
  document.getElementById('posSearchDropdown').classList.add('hidden');
  document.getElementById('posKodeInput').value = reg.id_scanreg;

  const card = document.getElementById('posSelectedCard');
  card.classList.remove('hidden');
  card.innerHTML = `
    <div class="flex items-center justify-between">
      <strong class="text-slate-900 text-sm">${reg.nama}</strong>
      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">Paket ${reg.paket}</span>
    </div>
    <div class="text-slate-600 font-mono text-[11px]">ID Reg: ${reg.id_scanreg} | No.${reg.nomor} | Lokasi: ${reg.lokasi || '-'}</div>
  `;
}

function getPendingParticipantsForActivePos() {
  const { appState, currentUser } = store;
  const jenisAktif = (document.getElementById('posJenisSampel')?.value || currentUser?.posSampel || '').trim().toUpperCase();
  const tglMode = document.getElementById('filterTglPendingPos')?.value || 'TODAY';
  const paketMap = appState.config.paketMap || {};

  const list = (appState.regList || []).filter(r => {
    if (tglMode === 'TODAY' && r.tglMCU !== appState.today) return false;
    const rawPaket = String(r.paket || 'A').trim().toUpperCase().replace(/^PAKET\s+/i, '');
    const pkgRules = paketMap[rawPaket] || {};
    if (Number(pkgRules[jenisAktif] || 0) !== 1) return false;

    const collectedSet = new Set((r.collectedSamples || []).map(s => String(s).trim().toUpperCase()));
    const markedMissingInQC = isSampleMarkedMissingInQC(r.id_scanreg, jenisAktif);
    return !(collectedSet.has(jenisAktif) && !markedMissingInQC);
  });

  return { jenisAktif, tglMode, list };
}

function renderPendingPosList() {
  if (!store.appState) return;
  const { jenisAktif, list } = getPendingParticipantsForActivePos();
  document.getElementById('lblPosPendingName').textContent = jenisAktif;
  document.getElementById('badgePendingPosCount').textContent = `${list.length} Peserta`;

  const tbody = document.getElementById('tbodyPendingPos');
  tbody.innerHTML = list.map(r => `
    <tr class="hover:bg-blue-50">
      <td class="p-2 font-mono"><strong>${r.nomor}</strong><span class="block text-[10px] text-slate-400">${r.nik || '-'}</span></td>
      <td class="p-2 font-semibold text-slate-900">${r.nama}<span class="block text-[10px] font-normal text-slate-400">Reg: ${r.id_scanreg}</span></td>
      <td class="p-2"><span class="px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 font-bold text-[10px]">Paket ${r.paket}</span><span class="block text-[10px] text-slate-500">${r.lokasi || '-'}</span></td>
      <td class="p-2">${r.sudahQC ? '<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">Sudah QC</span>' : '<span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">Belum QC</span>'}</td>
      <td class="p-2 text-right"><button type="button" data-id-reg="${r.id_scanreg}" class="btn-pick-pending bg-amber-600 hover:bg-amber-700 text-white px-2.5 py-1 rounded text-[11px] font-bold">Pilih</button></td>
    </tr>
  `).join('') || `<tr><td colspan="5" class="p-3 text-center text-slate-400">Semua peserta wajib ${jenisAktif} sudah diambil.</td></tr>`;

  tbody.querySelectorAll('.btn-pick-pending').forEach(btn => {
    btn.addEventListener('click', () => {
      const found = (store.appState.regList || []).find(x => String(x.id_scanreg) === btn.getAttribute('data-id-reg'));
      if (found) selectParticipantForPos(found);
    });
  });
}

function exportPendingPosCSV() {
  const { appState } = store;
  const { jenisAktif, list } = getPendingParticipantsForActivePos();
  if (!list.length) { showAlert(`Semua peserta wajib ${jenisAktif} sudah diambil.`, 'bg-emerald-100 text-emerald-800'); return; }
  const lines = [
    `No,ID_ScanREG,Nomor,NIK,Nama,Paket,Lokasi,Tgl_MCU,Jam_REG`,
    ...list.map((r, i) => [i + 1, r.id_scanreg, r.nomor, `"${r.nik || ''}"`, `"${r.nama}"`, r.paket, `"${r.lokasi || ''}"`, r.tglMCU, r.jamReg].join(','))
  ];
  downloadCSVFile(`BelumAmbil_Pos_${jenisAktif}_${appState.today}.csv`, lines);
}

function printPendingPosList() {
  const { appState } = store;
  const { jenisAktif, list } = getPendingParticipantsForActivePos();
  if (!list.length) return;
  const rowsHtml = list.map((r, i) => `<tr><td style="border:1px solid #333;padding:4px">${i + 1}</td><td style="border:1px solid #333;padding:4px">${r.nomor}</td><td style="border:1px solid #333;padding:4px">${r.nama}</td><td style="border:1px solid #333;padding:4px">${r.paket}</td><td style="border:1px solid #333;padding:4px">${r.lokasi || '-'}</td></tr>`).join('');
  printHTMLDocument(`<html><body style="font-family:Arial;font-size:12px"><h3>BELUM AMBIL SAMPEL — POS ${jenisAktif} (${appState.today})</h3><table style="border-collapse:collapse;width:100%"><thead><tr><th style="border:1px solid #333;padding:4px">No</th><th style="border:1px solid #333;padding:4px">Nomor</th><th style="border:1px solid #333;padding:4px">Nama</th><th style="border:1px solid #333;padding:4px">Paket</th><th style="border:1px solid #333;padding:4px">Lokasi</th></tr></thead><tbody>${rowsHtml}</tbody></table></body></html>`);
}

async function submitPosSampelForm(e) {
  e.preventDefault();
  const rawKode = document.getElementById('posKodeInput').value.trim();
  if (!rawKode) return;

  const res = await postGAS({
    action: 'scanPosSampel',
    kode: selectedPosReg ? selectedPosReg.id_scanreg : rawKode,
    jenisSampel: document.getElementById('posJenisSampel').value,
    statusSampel: document.getElementById('posStatusSampel').value,
    forceSusulan: document.getElementById('posForceSusulan').checked,
    petugas: store.currentUser.nama
  });

  if (res.status === 'locked_qc') {
    document.getElementById('posSusulanWrapper').classList.remove('hidden');
    return;
  }
  if (res.status === 'success') {
    document.getElementById('posKodeInput').value = '';
    document.getElementById('posSelectedCard').classList.add('hidden');
    document.getElementById('posSusulanWrapper').classList.add('hidden');
    document.getElementById('posForceSusulan').checked = false;
    selectedPosReg = null;
  }
}