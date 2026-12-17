import { store } from '../config.js';
import { postGAS } from '../api.js';
import { hideAlert, showAlert, formatDisplayDateDMMMYYYY } from '../utils.js';

let scanMode = 'reg';
let selectedMasterKary = null;
let selectedQCReg = null;
let html5QrCode = null;
let cameraActive = false;
let helpers = {};

export function getTemplate() {
  return `
    <section id="tab-scan" class="tab-panel hidden space-y-4">
      <div class="bg-white rounded-2xl shadow-sm p-5 max-w-2xl mx-auto">
        <div id="scanModeSwitcher" class="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl mb-4">
          <button type="button" id="modeRegBtn" class="py-2.5 rounded-lg font-bold text-sm bg-blue-600 text-white shadow">
            ScanREG (Hadir)
          </button>
          <button type="button" id="modeQcBtn" class="py-2.5 rounded-lg font-bold text-sm text-slate-600">
            Scan QC Kembali
          </button>
        </div>

        <div class="mb-3">
          <div id="reader" class="w-full rounded-xl overflow-hidden border bg-black"></div>
          <div class="flex justify-end mt-2">
            <button type="button" id="btnToggleCamScan" class="text-xs text-blue-600 font-semibold hover:underline">
              Aktifkan / Matikan Kamera
            </button>
          </div>
        </div>

        <form id="scanForm" class="space-y-3">
          <div class="relative">
            <label class="block text-xs font-bold text-slate-600 mb-1" id="scanInputLabel">
              Cari Nama / NIK / Nomor atau Scan Barcode
            </label>
            <input type="text" id="scanInput" placeholder="Ketik Nama atau Scan NIK / Nomor..." autocomplete="off"
              class="w-full border-2 border-slate-300 focus:border-blue-600 rounded-xl px-4 py-3 text-base font-mono focus:outline-none">
            <div id="regSearchDropdown" class="hidden mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg max-h-60 overflow-y-auto divide-y z-20"></div>
          </div>

          <div id="regDetailCard" class="hidden bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-3">
            <div class="flex items-center justify-between border-b border-blue-200 pb-2">
              <div>
                <span class="text-[11px] font-bold uppercase text-blue-700 tracking-wide">Verifikasi & Lengkapi Data Peserta</span>
                <h3 class="font-extrabold text-base text-slate-900" id="verifNama">-</h3>
              </div>
              <span id="verifStatusBadge" class="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800">Belum MCU</span>
            </div>
            <p id="verifMissingHint" class="hidden text-[11px] font-semibold text-amber-800 bg-amber-100/80 px-2.5 py-1.5 rounded-lg">
              Kolom bertanda kuning masih kosong di DataKary — silakan isi langsung sebelum menyimpan ScanREG.
            </p>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div class="bg-white p-2 rounded-lg border"><span class="text-slate-400 block text-[10px]">Nomor_</span><strong id="verifNomor">-</strong></div>
              <div class="bg-white p-2 rounded-lg border" id="boxVerifNIK"><span class="text-slate-400 block text-[10px]">NIK_</span><div id="verifNIKContainer"></div></div>
              <div class="bg-white p-2 rounded-lg border" id="boxVerifJK"><span class="text-slate-400 block text-[10px]">Jenis Kelamin (JK_)</span><div id="verifJKContainer"></div></div>
              <div class="bg-white p-2 rounded-lg border" id="boxVerifTglLahir"><span class="text-slate-400 block text-[10px]">Tgl_Lahir_</span><div id="verifTglLahirContainer"></div></div>
              <div class="bg-white p-2 rounded-lg border" id="boxVerifPaket"><span class="text-slate-400 block text-[10px]">Paket_</span><div id="verifPaketContainer"></div></div>
              <div class="bg-white p-2 rounded-lg border" id="boxVerifNoReg"><span class="text-slate-400 block text-[10px]">No_Reg_</span><div id="verifNoRegContainer"></div></div>
              <div class="bg-white p-2 rounded-lg border sm:col-span-2" id="boxVerifDept"><span class="text-slate-400 block text-[10px]">Departement_</span><div id="verifDeptContainer"></div></div>
              <div class="bg-white p-2 rounded-lg border" id="boxVerifLokasi"><span class="text-slate-400 block text-[10px]">Lokasi_</span><div id="verifLokasiContainer"></div></div>
            </div>
          </div>

          <div id="regOptionsWrapper" class="space-y-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Status MCU *</label>
                <select id="regStatusMCU" class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm font-bold bg-white">
                  <option value="Baru">Baru (Kunjungan Pertama)</option>
                  <option value="Melengkapi Pemeriksaan">Melengkapi Pemeriksaan (Lanjutan)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold text-slate-700 mb-1">Keterangan MCU (Opsional)</label>
                <input type="text" id="regKeteranganMCU" placeholder="Kosongkan jika tidak ada catatan"
                  class="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white">
              </div>
            </div>
          </div>

          <div id="qcNoteWrapper" class="hidden space-y-2.5 bg-indigo-50 p-3.5 rounded-xl border border-indigo-200">
            <div class="flex items-center justify-between">
              <span class="text-xs font-bold text-indigo-950">Validasi Pos Sampel & Status QC</span>
              <button type="button" id="btnClearQCNote" class="text-rose-600 hover:underline text-[11px] font-bold">Kosongkan NOTE_</button>
            </div>
            <div id="qcSamplePreviewBox" class="hidden bg-white p-2.5 rounded-lg border border-indigo-100 text-xs space-y-1.5"></div>
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label class="block text-xs font-bold text-indigo-900 mb-1">QCStatusMCU *</label>
                <select id="qcStatusMCUInput" class="w-full border border-indigo-300 rounded-lg px-2.5 py-2 text-sm bg-white font-bold text-slate-800">
                  <option value="Completed">Completed</option>
                  <option value="Not Completed">Not Completed</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <label class="block text-xs font-bold text-indigo-900 mb-1">NOTE_ QC (Otomatis terisi, bebas diedit)</label>
                <input type="text" id="qcNoteInput" placeholder="Kosong = semua sampel dianggap lengkap..."
                  class="w-full border border-indigo-300 rounded-lg px-3 py-2 text-sm bg-white font-semibold text-rose-700">
              </div>
            </div>
            <div class="flex flex-wrap gap-1.5 items-center">
              <span class="text-[11px] text-indigo-700 font-medium">Tambah tag sampel:</span>
              <div id="quickNoteChips" class="flex flex-wrap gap-1.5"></div>
            </div>
          </div>

          <button type="submit" id="btnSubmitScan" class="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow">
            Simpan ScanREG
          </button>
        </form>
      </div>
    </section>
  `;
}

export function init(appHelpers) {
  helpers = appHelpers;
  document.getElementById('modeRegBtn').addEventListener('click', () => setScanMode('reg'));
  document.getElementById('modeQcBtn').addEventListener('click', () => setScanMode('qc'));
  document.getElementById('scanInput').addEventListener('input', handleScanInputSearch);
  document.getElementById('scanForm').addEventListener('submit', submitScanForm);
  document.getElementById('qcNoteInput').addEventListener('input', syncQCStatusFromNote);
  document.getElementById('btnClearQCNote').addEventListener('click', () => {
    const inp = document.getElementById('qcNoteInput');
    inp.value = '';
    syncQCStatusFromNote();
    inp.focus();
  });
  document.getElementById('btnToggleCamScan').addEventListener('click', () => {
    if (cameraActive && html5QrCode) {
      html5QrCode.stop().then(() => { cameraActive = false; });
    } else {
      html5QrCode = new Html5Qrcode('reader');
      html5QrCode.start({ facingMode: 'environment' }, { fps: 10, qrbox: { width: 250, height: 150 } }, (txt) => {
        document.getElementById('scanInput').value = txt;
        handleScanInputSearch();
      }).then(() => { cameraActive = true; }).catch(() => alert('Kamera tidak tersedia.'));
    }
  });
}

export function configureRoleMode(mode) {
  document.getElementById('scanModeSwitcher').classList.add('hidden');
  setScanMode(mode);
}

export function setScanMode(mode) {
  hideAlert();
  scanMode = mode;
  const isReg = mode === 'reg';
  selectedMasterKary = null;
  selectedQCReg = null;
  document.getElementById('scanInput').value = '';
  document.getElementById('regSearchDropdown').classList.add('hidden');
  document.getElementById('regDetailCard').classList.add('hidden');
  document.getElementById('qcSamplePreviewBox').classList.add('hidden');

  document.getElementById('modeRegBtn').className = isReg ? 'py-2.5 rounded-lg font-bold text-sm bg-blue-600 text-white shadow' : 'py-2.5 rounded-lg font-bold text-sm text-slate-600';
  document.getElementById('modeQcBtn').className = !isReg ? 'py-2.5 rounded-lg font-bold text-sm bg-indigo-600 text-white shadow' : 'py-2.5 rounded-lg font-bold text-sm text-slate-600';
  document.getElementById('regOptionsWrapper').classList.toggle('hidden', !isReg);
  document.getElementById('qcNoteWrapper').classList.toggle('hidden', isReg);

  document.getElementById('scanInputLabel').textContent = isReg
    ? 'Cari Nama / NIK / Nomor atau Scan Barcode'
    : 'Cari Nama / NIK / Nomor / ID Reg atau Scan Barcode QC';
  document.getElementById('scanInput').placeholder = isReg
    ? 'Ketik Nama atau Scan NIK / Nomor...'
    : 'Ketik Nama atau Scan ID Reg / NIK / Nomor...';

  const btn = document.getElementById('btnSubmitScan');
  btn.disabled = false;
  btn.textContent = isReg ? 'Simpan ScanREG' : 'Simpan Scan QC Kembali';
  btn.className = isReg ? 'w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl shadow' : 'w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl shadow';
}

export function render() {
  const { appState } = store;
  if (!appState) return;
  const container = document.getElementById('quickNoteChips');
  container.innerHTML = '';
  (appState.config.sampleColumns || []).forEach(col => {
    const tag = `-${col.toUpperCase()}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = tag;
    btn.className = 'px-2.5 py-1 rounded-md bg-white border border-indigo-300 text-indigo-800 text-xs font-bold';
    btn.onclick = () => {
      const inp = document.getElementById('qcNoteInput');
      if (!inp.value.toUpperCase().includes(tag)) inp.value = inp.value ? `${inp.value}, ${tag}` : tag;
      syncQCStatusFromNote();
    };
    container.appendChild(btn);
  });
}

function syncQCStatusFromNote() {
  const noteVal = document.getElementById('qcNoteInput').value.trim();
  document.getElementById('qcStatusMCUInput').value = noteVal ? 'Not Completed' : 'Completed';
}

function handleScanInputSearch() {
  hideAlert();
  const { appState } = store;
  const q = document.getElementById('scanInput').value.trim().toLowerCase();
  const dropdown = document.getElementById('regSearchDropdown');
  const detailCard = document.getElementById('regDetailCard');
  const qcBox = document.getElementById('qcSamplePreviewBox');

  selectedMasterKary = null;
  selectedQCReg = null;

  if (!q || !appState) {
    dropdown.classList.add('hidden');
    detailCard.classList.add('hidden');
    qcBox.classList.add('hidden');
    return;
  }

  if (scanMode === 'qc') {
    const regList = appState.regList || [];
    const exactReg = regList.find(r =>
      String(r.id_scanreg).toLowerCase() === q ||
      String(r.nik).toLowerCase() === q ||
      String(r.nomor).toLowerCase() === q
    );
    if (exactReg) { selectParticipantForQC(exactReg); return; }

    const matches = regList.filter(r =>
      String(r.nama).toLowerCase().includes(q) ||
      String(r.nik).toLowerCase().includes(q) ||
      String(r.nomor).toLowerCase().includes(q) ||
      String(r.id_scanreg).toLowerCase().includes(q)
    ).slice(0, 15);

    dropdown.classList.remove('hidden');
    if (matches.length === 0) {
      qcBox.classList.add('hidden');
      dropdown.innerHTML = `<div class="p-3 text-center text-xs font-semibold text-rose-700 bg-rose-50">Peserta "${document.getElementById('scanInput').value}" belum ditemukan di daftar ScanREG_.</div>`;
      return;
    }

    dropdown.innerHTML = matches.map(r => `
      <button type="button" data-id-reg="${r.id_scanreg}" class="qc-pick-item w-full text-left p-2.5 hover:bg-indigo-50 flex items-center justify-between gap-2">
        <div>
          <div class="font-bold text-xs text-slate-900">${r.nama}</div>
          <div class="text-[11px] text-slate-500 font-mono">Reg: ${r.id_scanreg} | No.${r.nomor} | NIK: ${r.nik || '-'}</div>
        </div>
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${r.sudahQC ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'}">
          ${r.sudahQC ? 'Sudah QC' : 'Belum QC'}
        </span>
      </button>
    `).join('');

    dropdown.querySelectorAll('.qc-pick-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const found = regList.find(x => String(x.id_scanreg) === btn.getAttribute('data-id-reg'));
        if (found) selectParticipantForQC(found);
      });
    });
    return;
  }

  // MODE SCANREG
  const exactMatch = (appState.masterList || []).find(m =>
    String(m.nik).toLowerCase() === q || String(m.nomor).toLowerCase() === q
  );
  if (exactMatch) { selectParticipantForReg(exactMatch); return; }

  const matches = (appState.masterList || []).filter(m =>
    String(m.nama).toLowerCase().includes(q) ||
    String(m.nik).toLowerCase().includes(q) ||
    String(m.nomor).toLowerCase().includes(q)
  ).slice(0, 15);

  dropdown.classList.remove('hidden');
  if (matches.length === 0) {
    detailCard.classList.add('hidden');
    dropdown.innerHTML = `
      <div class="p-3.5 text-center space-y-2 bg-amber-50">
        <p class="text-xs font-semibold text-amber-900">Peserta "${document.getElementById('scanInput').value}" tidak ditemukan di DataKary proyek ini.</p>
        <button type="button" id="btnQuickNewParticipant" class="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-1.5 rounded-lg text-xs font-bold shadow">
          + Tambah Peserta Baru Sekarang
        </button>
      </div>
    `;
    document.getElementById('btnQuickNewParticipant').addEventListener('click', () => {
      helpers.openNewParticipantModal(document.getElementById('scanInput').value.trim());
    });
    return;
  }

  dropdown.innerHTML = matches.map((m, idx) => {
    const alreadyRegToday = (appState.regList || []).find(r =>
      r.tglMCU === appState.today && (
        (m.nomor && String(r.nomor).trim().toUpperCase() === String(m.nomor).trim().toUpperCase()) ||
        (m.nik && String(r.nik).trim().toUpperCase() === String(m.nik).trim().toUpperCase())
      )
    );
    return `
      <button type="button" data-match-idx="${idx}"
        class="reg-pick-item w-full text-left p-2.5 flex items-center justify-between gap-2 ${alreadyRegToday ? 'bg-rose-50 hover:bg-rose-100' : 'hover:bg-blue-50'}">
        <div>
          <div class="font-bold text-xs text-slate-900">
            ${m.nama}
            ${alreadyRegToday ? `<span class="ml-1 px-1.5 py-0.5 rounded bg-rose-600 text-white text-[10px]">SUDAH REG (${alreadyRegToday.jamReg || '-'})</span>` : ''}
          </div>
          <div class="text-[11px] text-slate-500 font-mono">No.${m.nomor} | NIK: ${m.nik || '-'} | TTL: ${formatDisplayDateDMMMYYYY(m.tglLahir) || '-'}</div>
        </div>
        <span class="px-2 py-0.5 rounded text-[10px] font-bold ${alreadyRegToday ? 'bg-rose-200 text-rose-900' : (m.sudahPernahReg ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800')}">
          ${alreadyRegToday ? 'Sudah REG Hari Ini' : (m.sudahPernahReg ? 'Pernah REG' : 'Belum MCU')}
        </span>
      </button>
    `;
  }).join('');

  dropdown.querySelectorAll('.reg-pick-item').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = matches[Number(btn.getAttribute('data-match-idx'))];
      if (item) selectParticipantForReg(item);
    });
  });
}

export function selectParticipantForQC(reg) {
  selectedQCReg = reg;
  document.getElementById('regSearchDropdown').classList.add('hidden');
  document.getElementById('scanInput').value = reg.id_scanreg;

  const { appState } = store;
  const box = document.getElementById('qcSamplePreviewBox');
  const noteInp = document.getElementById('qcNoteInput');
  const pkgSamples = (appState.config.paketMap || {})[reg.paket] || {};
  const collected = new Set((reg.collectedSamples || []).map(s => s.toUpperCase()));
  const autoMinus = [];
  const badges = [];

  (appState.config.sampleColumns || []).forEach(col => {
    if (Number(pkgSamples[col] || 0) === 1) {
      if (collected.has(col)) {
        badges.push(`<span class="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold">✓ ${col}</span>`);
      } else {
        autoMinus.push(`-${col}`);
        badges.push(`<span class="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">✕ ${col} (Belum di Pos)</span>`);
      }
    }
  });

  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="flex items-center justify-between">
      <div class="font-bold text-slate-800">${reg.nama} <span class="text-slate-500 font-normal">(No.${reg.nomor} | Paket ${reg.paket})</span></div>
      <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">${reg.statusMCU}</span>
    </div>
    <div class="flex flex-wrap gap-1 pt-0.5">${badges.join('') || '<span class="text-slate-400">Tidak ada sampel wajib</span>'}</div>
  `;
  noteInp.value = autoMinus.join(', ');
  syncQCStatusFromNote();
}

export function selectParticipantForReg(kary) {
  hideAlert();
  const { appState } = store;
  selectedMasterKary = kary;
  document.getElementById('regSearchDropdown').classList.add('hidden');
  document.getElementById('scanInput').value = kary.nik || kary.nomor;

  document.getElementById('regDetailCard').classList.remove('hidden');
  document.getElementById('verifNama').textContent = kary.nama || '-';
  document.getElementById('verifNomor').textContent = kary.nomor || '-';

  let hasEmptyField = false;
  const renderField = (boxId, containerId, val, inputHtml) => {
    const box = document.getElementById(boxId);
    const container = document.getElementById(containerId);
    const cleanVal = String(val || '').trim();
    if (cleanVal) {
      box.className = 'bg-white p-2 rounded-lg border' + (boxId === 'boxVerifDept' ? ' sm:col-span-2' : '');
      container.innerHTML = `<strong class="text-slate-800">${cleanVal}</strong>`;
    } else {
      hasEmptyField = true;
      box.className = 'bg-amber-50 p-2 rounded-lg border-2 border-amber-400' + (boxId === 'boxVerifDept' ? ' sm:col-span-2' : '');
      container.innerHTML = inputHtml;
    }
  };

  renderField('boxVerifNIK', 'verifNIKContainer', kary.nik, `<input type="text" id="editVerifNIK" placeholder="Isi NIK..." class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs font-mono bg-white mt-0.5">`);
  renderField('boxVerifJK', 'verifJKContainer', kary.jk, `<select id="editVerifJK" class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs font-bold bg-white mt-0.5"><option value="">--</option><option value="L">L</option><option value="P">P</option></select>`);
  renderField('boxVerifTglLahir', 'verifTglLahirContainer', formatDisplayDateDMMMYYYY(kary.tglLahir), `<input type="date" id="editVerifTglLahir" class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs bg-white mt-0.5">`);
  const pkgOptions = (appState.config.packages || [{ paket: 'A' }]).map(p => `<option value="${p.paket}">${p.paket}</option>`).join('');
  renderField('boxVerifPaket', 'verifPaketContainer', kary.paket, `<select id="editVerifPaket" class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs font-bold bg-white mt-0.5">${pkgOptions}</select>`);
  renderField('boxVerifNoReg', 'verifNoRegContainer', kary.noReg, `<input type="text" id="editVerifNoReg" placeholder="Isi No Reg..." class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs uppercase bg-white mt-0.5">`);
  renderField('boxVerifDept', 'verifDeptContainer', kary.departement, `<input type="text" id="editVerifDept" placeholder="Isi Departemen..." class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs uppercase bg-white mt-0.5">`);
  renderField('boxVerifLokasi', 'verifLokasiContainer', kary.lokasi, `<input type="text" id="editVerifLokasi" placeholder="Isi Lokasi..." class="w-full border border-amber-300 rounded px-1.5 py-1 text-xs uppercase bg-white mt-0.5">`);

  document.getElementById('verifMissingHint').classList.toggle('hidden', !hasEmptyField);

  const badge = document.getElementById('verifStatusBadge');
  const statusSel = document.getElementById('regStatusMCU');
  if (kary.sudahPernahReg) {
    badge.textContent = 'Pernah REG Sebelumnya';
    badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-amber-100 text-amber-800';
    statusSel.value = 'Melengkapi Pemeriksaan';
  } else {
    badge.textContent = 'Belum MCU';
    badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-100 text-emerald-800';
    statusSel.value = 'Baru';
  }

  const existingToday = (appState.regList || []).find(r =>
    r.tglMCU === appState.today && (
      (kary.nomor && String(r.nomor).trim().toUpperCase() === String(kary.nomor).trim().toUpperCase()) ||
      (kary.nik && String(r.nik).trim().toUpperCase() === String(kary.nik).trim().toUpperCase())
    )
  );

  const submitBtn = document.getElementById('btnSubmitScan');
  if (existingToday) {
    badge.textContent = `Sudah REG Hari Ini (${existingToday.jamReg || '-'})`;
    badge.className = 'px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-rose-600 text-white';
    showAlert(`PERHATIAN: ${kary.nama} sudah melakukan ScanREG hari ini pukul ${existingToday.jamReg || '-'} (ID: ${existingToday.id_scanreg}).`, 'bg-rose-100 text-rose-900 border border-rose-300');
    submitBtn.disabled = true;
    submitBtn.classList.add('opacity-50', 'cursor-not-allowed');
  } else {
    submitBtn.disabled = false;
    submitBtn.classList.remove('opacity-50', 'cursor-not-allowed');
  }
}

async function submitScanForm(e) {
  e.preventDefault();
  const kode = document.getElementById('scanInput').value.trim();
  if (!kode) return;

  const submitBtn = document.getElementById('btnSubmitScan');
  submitBtn.disabled = true;
  submitBtn.classList.add('opacity-50');
  showAlert('Memproses data...', 'bg-slate-200 text-slate-800');

  const getVal = (id) => { const el = document.getElementById(id); return el ? el.value.trim() : ''; };
  const payload = scanMode === 'reg'
    ? {
        action: 'scanReg',
        kode: selectedMasterKary ? (selectedMasterKary.nik || selectedMasterKary.nomor) : kode,
        statusMCU: document.getElementById('regStatusMCU').value,
        keteranganMCU: document.getElementById('regKeteranganMCU').value,
        updatedFields: {
          nik: getVal('editVerifNIK'), jk: getVal('editVerifJK'), tglLahir: getVal('editVerifTglLahir'),
          paket: getVal('editVerifPaket'), noReg: getVal('editVerifNoReg'),
          departement: getVal('editVerifDept'), lokasi: getVal('editVerifLokasi')
        },
        petugas: store.currentUser.nama
      }
    : {
        action: 'scanQC',
        kode: selectedQCReg ? selectedQCReg.id_scanreg : kode,
        qcStatusMCU: document.getElementById('qcStatusMCUInput').value,
        note: document.getElementById('qcNoteInput').value,
        petugas: store.currentUser.nama
      };

  try {
    const res = await postGAS(payload);
    if (res.status === 'not_found' && scanMode === 'reg') {
      helpers.openNewParticipantModal(kode);
      return;
    }
    if (res.status === 'success') resetFormAfterSuccess();
  } finally {
    submitBtn.disabled = false;
    submitBtn.classList.remove('opacity-50');
    document.getElementById('scanInput').focus();
  }
}

export function resetFormAfterSuccess() {
  document.getElementById('scanInput').value = '';
  document.getElementById('regDetailCard').classList.add('hidden');
  document.getElementById('regSearchDropdown').classList.add('hidden');
  document.getElementById('regKeteranganMCU').value = '';
  document.getElementById('qcNoteInput').value = '';
  document.getElementById('qcSamplePreviewBox').classList.add('hidden');
  selectedMasterKary = null;
  selectedQCReg = null;
}