import { store } from '../config.js';
import { postGAS } from '../api.js';
import { hideAlert, showAlert, formatDisplayDateDMMMYYYY } from '../utils.js';

let selectedPemfisReg = null;
let html5QrPemfis = null;
let cameraPemfisActive = false;

export function getTemplate() {
  return `
    <section id="tab-pemfis" class="tab-panel hidden space-y-4">
      <div class="bg-white rounded-2xl shadow-sm p-5 max-w-2xl mx-auto space-y-3">
        <div class="flex items-center justify-between">
          <h2 class="font-bold text-base text-slate-800">Input Pemeriksaan Fisik Dokter</h2>
          <span class="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-[11px] font-bold">
            Hanya Peserta Sudah ScanREG_
          </span>
        </div>

        <div class="mb-2">
          <div id="readerPemfis" class="w-full rounded-xl overflow-hidden border bg-black"></div>
          <div class="flex justify-end mt-1.5">
            <button type="button" id="btnToggleCamPemfis" class="text-xs text-teal-700 font-semibold hover:underline">
              Aktifkan / Matikan Kamera
            </button>
          </div>
        </div>

        <form id="pemfisForm" class="space-y-3">
          <div class="relative">
            <label class="block text-xs font-bold text-slate-600 mb-1">
              Cari Nama / NIK / Nomor / ID Reg atau Scan Barcode (Peserta Sudah ScanREG)
            </label>
            <input type="text" id="pfKode" required placeholder="Ketik Nama atau Scan ID Reg / NIK / Nomor..." autocomplete="off"
              class="w-full border-2 border-teal-500 focus:border-teal-700 rounded-xl px-4 py-3 text-base font-mono focus:outline-none">
            <div id="pfSearchDropdown" class="hidden mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y z-20"></div>
          </div>

          <div id="pfSelectedCard" class="hidden bg-teal-50/80 border border-teal-200 rounded-xl p-3 text-xs space-y-1"></div>

          <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-sm">
            <div><label class="text-[11px] font-semibold text-slate-500">Tekanan Darah (mmHg)</label><input type="text" id="pfTD" placeholder="120/80" class="w-full border rounded-lg px-2.5 py-2"></div>
            <div><label class="text-[11px] font-semibold text-slate-500">Nadi (x/mnt)</label><input type="number" id="pfNadi" placeholder="80" class="w-full border rounded-lg px-2.5 py-2"></div>
            <div><label class="text-[11px] font-semibold text-slate-500">Suhu (°C)</label><input type="text" id="pfSuhu" placeholder="36.5" class="w-full border rounded-lg px-2.5 py-2"></div>
            <div><label class="text-[11px] font-semibold text-slate-500">Tinggi Badan (cm)</label><input type="number" id="pfTB" placeholder="168" class="w-full border rounded-lg px-2.5 py-2"></div>
            <div><label class="text-[11px] font-semibold text-slate-500">Berat Badan (kg)</label><input type="number" id="pfBB" placeholder="65" class="w-full border rounded-lg px-2.5 py-2"></div>
            <div><label class="text-[11px] font-semibold text-slate-500">Visus Mata</label><input type="text" id="pfVisus" placeholder="6/6" class="w-full border rounded-lg px-2.5 py-2"></div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-sm">
            <div class="sm:col-span-2">
              <label class="text-[11px] font-semibold text-slate-500">Keluhan / Temuan Fisik</label>
              <input type="text" id="pfKeluhan" placeholder="Normal / Tidak ada keluhan" class="w-full border rounded-lg px-2.5 py-2">
            </div>
            <div>
              <label class="text-[11px] font-semibold text-slate-500">Kesimpulan</label>
              <select id="pfKesimpulan" class="w-full border rounded-lg px-2.5 py-2 font-semibold">
                <option value="Fit">Fit to Work</option>
                <option value="Fit with Note">Fit with Note</option>
                <option value="Temporary Unfit">Temporary Unfit</option>
              </select>
            </div>
          </div>

          <button type="submit" id="btnSubmitPemfis" class="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold py-3 rounded-xl shadow">
            Simpan Hasil Pemeriksaan Fisik
          </button>
        </form>
      </div>

      <div class="bg-white rounded-2xl shadow-sm p-4 max-w-4xl mx-auto">
        <h3 class="font-bold text-sm mb-2">Riwayat Pemeriksaan Fisik Terbaru</h3>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs border-collapse">
            <thead><tr class="bg-slate-100"><th class="p-2">No</th><th class="p-2">Nama</th><th class="p-2">TD / Nadi</th><th class="p-2">TB / BB</th><th class="p-2">Visus</th><th class="p-2">Kesimpulan</th><th class="p-2">Dokter</th></tr></thead>
            <tbody id="tbodyPemfis" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

export function init() {
  document.getElementById('pfKode').addEventListener('input', handlePemfisInputSearch);
  document.getElementById('pemfisForm').addEventListener('submit', submitPemfisForm);
  document.getElementById('btnToggleCamPemfis').addEventListener('click', () => {
    if (cameraPemfisActive && html5QrPemfis) {
      html5QrPemfis.stop().then(() => { cameraPemfisActive = false; });
    } else {
      html5QrPemfis = new Html5Qrcode('readerPemfis');
      html5QrPemfis.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 150 } }, (txt) => {
        document.getElementById('pfKode').value = txt;
        handlePemfisInputSearch();
      }).then(() => { cameraPemfisActive = true; }).catch(() => alert('Kamera tidak tersedia.'));
    }
  });
}

export function render() {
  const { appState } = store;
  if (!appState) return;
  document.getElementById('tbodyPemfis').innerHTML = (appState.recentPemfis || []).map(p => `
    <tr><td class="p-2 font-mono">${p.nomor}</td><td class="p-2 font-semibold">${p.nama}</td>
    <td class="p-2">${p.td} / ${p.nadi}</td><td class="p-2">${p.tb}cm / ${p.bb}kg</td>
    <td class="p-2">${p.visus}</td><td class="p-2 font-bold text-teal-700">${p.kesimpulan}</td><td class="p-2">${p.dokter}</td></tr>
  `).join('');
}

function handlePemfisInputSearch() {
  hideAlert();
  const { appState } = store;
  const q = document.getElementById('pfKode').value.trim().toLowerCase();
  const dropdown = document.getElementById('pfSearchDropdown');
  const card = document.getElementById('pfSelectedCard');
  selectedPemfisReg = null;

  if (!q || !appState) {
    dropdown.classList.add('hidden');
    card.classList.add('hidden');
    return;
  }

  const regList = appState.regList || [];
  const exactReg = regList.find(r =>
    String(r.id_scanreg).toLowerCase() === q ||
    String(r.nik).toLowerCase() === q ||
    String(r.nomor).toLowerCase() === q
  );
  if (exactReg) { selectParticipantForPemfis(exactReg); return; }

  const matches = regList.filter(r =>
    String(r.nama).toLowerCase().includes(q) ||
    String(r.nik).toLowerCase().includes(q) ||
    String(r.nomor).toLowerCase().includes(q) ||
    String(r.id_scanreg).toLowerCase().includes(q)
  ).slice(0, 15);

  dropdown.classList.remove('hidden');
  if (matches.length === 0) {
    card.classList.add('hidden');
    const inMasterBelumReg = (appState.masterList || []).find(m =>
      String(m.nama).toLowerCase().includes(q) || String(m.nik).toLowerCase() === q || String(m.nomor).toLowerCase() === q
    );
    dropdown.innerHTML = inMasterBelumReg
      ? `<div class="p-3 text-center text-xs font-semibold text-amber-900 bg-amber-50">Peserta <b>${inMasterBelumReg.nama}</b> (No.${inMasterBelumReg.nomor}) terdaftar di DataKary tetapi <b>BELUM melakukan ScanREG_</b>.</div>`
      : `<div class="p-3 text-center text-xs font-semibold text-rose-700 bg-rose-50">Peserta "${document.getElementById('pfKode').value}" belum ditemukan di daftar ScanREG_.</div>`;
    return;
  }

  dropdown.innerHTML = matches.map(r => {
    const sudahPemfis = (appState.recentPemfis || []).some(p => String(p.nomor).trim().toUpperCase() === String(r.nomor).trim().toUpperCase());
    return `
      <button type="button" data-id-reg="${r.id_scanreg}" class="pf-pick-item w-full text-left p-2.5 hover:bg-teal-50 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold text-xs text-slate-900">${r.nama}</div>
          <div class="text-[11px] text-slate-500 font-mono">Reg: ${r.id_scanreg} | No.${r.nomor} | NIK: ${r.nik || '-'}</div>
        </div>
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${sudahPemfis ? 'bg-emerald-100 text-emerald-800' : 'bg-teal-100 text-teal-800'}">
          ${sudahPemfis ? '✓ Sudah Pemfis' : 'Belum Pemfis'}
        </span>
      </button>
    `;
  }).join('');

  dropdown.querySelectorAll('.pf-pick-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const found = regList.find(x => String(x.id_scanreg) === btn.getAttribute('data-id-reg'));
      if (found) selectParticipantForPemfis(found);
    });
  });
}

function selectParticipantForPemfis(reg) {
  selectedPemfisReg = reg;
  document.getElementById('pfSearchDropdown').classList.add('hidden');
  document.getElementById('pfKode').value = reg.id_scanreg;

  const card = document.getElementById('pfSelectedCard');
  card.classList.remove('hidden');
  card.innerHTML = `
    <div class="flex items-center justify-between">
      <strong class="text-slate-900 text-sm">${reg.nama}</strong>
      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-teal-100 text-teal-800">${reg.statusMCU} • Paket ${reg.paket}</span>
    </div>
    <div class="text-slate-600 font-mono text-[11px]">
      ID Reg: ${reg.id_scanreg} | No.${reg.nomor} | NIK: ${reg.nik || '-'} | TTL: ${formatDisplayDateDMMMYYYY(reg.tglLahir) || '-'} (${reg.jk || '-'})
    </div>
  `;
}

async function submitPemfisForm(e) {
  e.preventDefault();
  const rawKode = document.getElementById('pfKode').value.trim();
  if (!rawKode) return;

  const kodeUpper = (selectedPemfisReg ? selectedPemfisReg.id_scanreg : rawKode).toUpperCase();
  const validReg = (store.appState.regList || []).find(r =>
    String(r.id_scanreg).trim().toUpperCase() === kodeUpper ||
    String(r.nomor).trim().toUpperCase() === kodeUpper ||
    String(r.nik).trim().toUpperCase() === kodeUpper
  );

  if (!validReg) {
    showAlert(`Peserta "${rawKode}" belum melakukan ScanREG_! Pilih peserta dari hasil pencarian.`, 'bg-rose-100 text-rose-900 border border-rose-300');
    return;
  }

  const btn = document.getElementById('btnSubmitPemfis');
  btn.disabled = true;
  showAlert('Menyimpan pemeriksaan fisik...', 'bg-slate-200 text-slate-800');
  try {
    const res = await postGAS({
      action: 'savePemfis',
      kode: validReg.id_scanreg,
      td: document.getElementById('pfTD').value,
      nadi: document.getElementById('pfNadi').value,
      suhu: document.getElementById('pfSuhu').value,
      tb: document.getElementById('pfTB').value,
      bb: document.getElementById('pfBB').value,
      visus: document.getElementById('pfVisus').value,
      keluhan: document.getElementById('pfKeluhan').value,
      kesimpulan: document.getElementById('pfKesimpulan').value,
      dokter: store.currentUser.nama
    });
    if (res.status === 'success') {
      e.target.reset();
      selectedPemfisReg = null;
      document.getElementById('pfSelectedCard').classList.add('hidden');
      document.getElementById('pfKode').focus();
    }
  } finally {
    btn.disabled = false;
  }
}