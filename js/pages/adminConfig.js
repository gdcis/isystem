import { store } from '../config.js';
import { postGAS } from '../api.js';
import { showAlert } from '../utils.js';

export function getTemplate() {
  return `
    <section id="tab-config" class="tab-panel hidden space-y-4 max-w-4xl mx-auto">
      <!-- 0. MANAJEMEN PROYEK / LOKASI ONSITE MCU -->
      <div class="bg-white rounded-2xl shadow-sm p-5 space-y-3 border border-blue-200">
        <div>
          <h2 class="font-bold text-base text-slate-900">0. Manajemen Lokasi / Proyek Onsite MCU (Projects_)</h2>
          <p class="text-xs text-slate-500">Tambahkan event/lokasi MCU baru agar petugas dapat memilihnya saat login dalam 1 link yang sama.</p>
        </div>
        <form id="formNewProject" class="grid grid-cols-1 sm:grid-cols-6 gap-2">
          <input type="text" id="projCode" required placeholder="Kode (MCU-2026-02)" class="border rounded-lg px-2.5 py-2 text-xs font-mono uppercase">
          <input type="text" id="projName" required placeholder="Nama Proyek MCU" class="border rounded-lg px-2.5 py-2 text-xs sm:col-span-2">
          <input type="text" id="projClient" placeholder="Nama Perusahaan/Klien" class="border rounded-lg px-2.5 py-2 text-xs">
          <input type="text" id="projLoc" placeholder="Lokasi Default" class="border rounded-lg px-2.5 py-2 text-xs uppercase">
          <select id="projStatus" class="border rounded-lg px-2.5 py-2 text-xs font-bold">
            <option value="AKTIF">AKTIF</option>
            <option value="SELESAI">SELESAI</option>
          </select>
          <button type="submit" class="sm:col-span-6 bg-blue-700 hover:bg-blue-800 text-white font-bold py-2 rounded-lg text-xs">
            + Simpan / Perbarui Proyek MCU
          </button>
        </form>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead><tr class="bg-slate-100"><th class="p-2">Kode Project</th><th class="p-2">Nama Proyek</th><th class="p-2">Klien</th><th class="p-2">Lokasi Default</th><th class="p-2">Status</th></tr></thead>
            <tbody id="tbodyProjects" class="divide-y"></tbody>
          </table>
        </div>
      </div>

      <!-- 1. KONFIGURASI SAMPEL MCU -->
      <div class="bg-white rounded-2xl shadow-sm p-5">
        <h2 class="font-bold text-base mb-1">1. Konfigurasi Sampel MCU Proyek Aktif (MasterPaket)</h2>
        <div class="flex gap-2 my-3">
          <input type="text" id="newSampleColName" placeholder="Nama sampel baru (misal: THORAX)" class="border rounded-lg px-3 py-2 text-sm flex-1 uppercase">
          <button type="button" id="btnAddSampleCol" class="bg-slate-800 text-white px-3 py-2 rounded-lg text-xs font-bold">+ Sampel</button>
          <button type="button" id="btnAddPkgRow" class="bg-blue-600 text-white px-3 py-2 rounded-lg text-xs font-bold">+ Paket</button>
        </div>
        <div class="overflow-x-auto mb-3"><table class="w-full text-left border text-sm" id="configTable"></table></div>
        <button type="button" id="btnSaveMasterPaket" class="w-full bg-emerald-600 text-white font-bold py-2.5 rounded-xl">Simpan MasterPaket</button>
      </div>

      <!-- 2. MANAJEMEN AKUN PETUGAS & HAK PROYEK -->
      <div class="bg-white rounded-2xl shadow-sm p-5 space-y-3">
        <h2 class="font-bold text-base">2. Manajemen Akun Petugas & Hak Akses Proyek (Users_)</h2>
        <form id="formAddUser" class="grid grid-cols-2 sm:grid-cols-6 gap-2">
          <input type="text" id="uUsername" required placeholder="Username" class="border rounded-lg px-2.5 py-2 text-xs">
          <input type="text" id="uPin" required placeholder="PIN" class="border rounded-lg px-2.5 py-2 text-xs">
          <input type="text" id="uNama" required placeholder="Nama Lengkap" class="border rounded-lg px-2.5 py-2 text-xs">
          <select id="uRole" class="border rounded-lg px-2.5 py-2 text-xs font-bold">
            <option value="KLINIK">KLINIK</option>
            <option value="PETUGAS">PETUGAS</option>
            <option value="REG">REG</option>
            <option value="DOKTER">DOKTER</option>
            <option value="POS_SAMPEL">POS_SAMPEL</option>
            <option value="QC">QC</option>
            <option value="ADMIN">ADMIN</option>
          </select>
          <input type="text" id="uPos" placeholder="Pos (EDTA/URINE)" class="border rounded-lg px-2.5 py-2 text-xs uppercase">
          <input type="text" id="uAllowedProj" value="ALL" placeholder="Proyek (ALL / KODE)" class="border rounded-lg px-2.5 py-2 text-xs uppercase font-mono">
          <button type="submit" class="col-span-2 sm:col-span-6 bg-blue-700 text-white font-bold py-2 rounded-lg text-xs">+ Tambah Akun Petugas</button>
        </form>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs">
            <thead>
              <tr class="bg-slate-100"><th class="p-2">Username</th><th class="p-2">Nama</th><th class="p-2">Role</th><th class="p-2">Pos</th><th class="p-2">Akses Proyek</th><th class="p-2 text-right">Reset PIN</th></tr>
            </thead>
            <tbody id="tbodyUsers" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

export function init() {
  document.getElementById('formNewProject').addEventListener('submit', async (e) => {
    e.preventDefault();
    await postGAS({
      action: 'saveProject',
      newProjectId: document.getElementById('projCode').value,
      namaProject: document.getElementById('projName').value,
      klien: document.getElementById('projClient').value,
      lokasiDefault: document.getElementById('projLoc').value,
      status: document.getElementById('projStatus').value
    });
    e.target.reset();
  });

  document.getElementById('btnAddSampleCol').addEventListener('click', () => {
    const name = document.getElementById('newSampleColName').value.trim().toUpperCase();
    if (!name || store.appState.config.sampleColumns.includes(name)) return;
    store.appState.config.sampleColumns.push(name);
    store.appState.config.packages.forEach(p => p.samples[name] = 1);
    document.getElementById('newSampleColName').value = '';
    renderConfigTable();
  });

  document.getElementById('btnAddPkgRow').addEventListener('click', () => {
    const samples = {};
    store.appState.config.sampleColumns.forEach(c => samples[c] = 1);
    store.appState.config.packages.push({ paket: 'B', samples });
    renderConfigTable();
  });

  document.getElementById('btnSaveMasterPaket').addEventListener('click', async () => {
    await postGAS({
      action: 'saveMasterPaket',
      sampleColumns: store.appState.config.sampleColumns,
      packages: store.appState.config.packages
    });
  });

  document.getElementById('formAddUser').addEventListener('submit', async (e) => {
    e.preventDefault();
    await postGAS({
      action: 'addUser',
      username: document.getElementById('uUsername').value,
      pin: document.getElementById('uPin').value,
      nama: document.getElementById('uNama').value,
      role: document.getElementById('uRole').value,
      posSampel: document.getElementById('uPos').value,
      allowedProjects: document.getElementById('uAllowedProj').value || 'ALL'
    });
    e.target.reset();
    document.getElementById('uAllowedProj').value = 'ALL';
  });
}

export function render() {
  const { appState } = store;
  if (!appState) return;

  document.getElementById('tbodyProjects').innerHTML = (appState.projects || []).map(p => `
    <tr>
      <td class="p-2 font-mono font-bold text-blue-700">${p.projectId}</td>
      <td class="p-2 font-semibold">${p.namaProject}</td>
      <td class="p-2">${p.klien || '-'}</td>
      <td class="p-2">${p.lokasiDefault || '-'}</td>
      <td class="p-2"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${p.status === 'AKTIF' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}">${p.status}</span></td>
    </tr>
  `).join('');

  renderConfigTable();

  const tbodyUsers = document.getElementById('tbodyUsers');
  tbodyUsers.innerHTML = (appState.users || []).map(u => `
    <tr class="hover:bg-slate-50">
      <td class="p-2 font-mono font-semibold">${u.username}</td>
      <td class="p-2 font-semibold">${u.nama}</td>
      <td class="p-2 font-bold text-blue-700">${u.role}</td>
      <td class="p-2">${u.posSampel || '-'}</td>
      <td class="p-2 font-mono text-[11px]">${u.allowedProjects || 'ALL'}</td>
      <td class="p-2 text-right">
        <button type="button" data-user="${u.username}" class="btn-reset-pin px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-[11px]">
          Reset ke Grnstic123!
        </button>
      </td>
    </tr>
  `).join('');

  tbodyUsers.querySelectorAll('.btn-reset-pin').forEach(btn => {
    btn.addEventListener('click', async () => {
      const uname = btn.getAttribute('data-user');
      if (!confirm(`Reset PIN ${uname} ke "Grnstic123!"?`)) return;
      showAlert(`Mereset PIN ${uname}...`, 'bg-slate-200 text-slate-800');
      await postGAS({ action: 'resetUserPin', username: uname });
    });
  });
}

function renderConfigTable() {
  const cols = store.appState.config.sampleColumns || [];
  const pkgs = store.appState.config.packages || [];
  const table = document.getElementById('configTable');
  let html = `<thead><tr class="bg-slate-100"><th class="p-2 border">Paket</th>${cols.map((c, idx) => `<th class="p-2 border text-center">${c} <button type="button" data-col-idx="${idx}" class="btn-del-col text-rose-600">×</button></th>`).join('')}</tr></thead><tbody>`;
  pkgs.forEach((p, pIdx) => {
    html += `<tr><td class="p-2 border"><input data-pkg-idx="${pIdx}" value="${p.paket}" class="inp-pkg-name w-16 border px-1 uppercase font-bold"></td>`;
    cols.forEach(c => {
      html += `<td class="p-2 border text-center"><input type="checkbox" data-pkg-idx="${pIdx}" data-col="${c}" class="chk-pkg-sample" ${p.samples[c] ? 'checked' : ''}></td>`;
    });
    html += `</tr>`;
  });
  table.innerHTML = html + '</tbody>';

  table.querySelectorAll('.btn-del-col').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.getAttribute('data-col-idx'));
      const col = store.appState.config.sampleColumns[idx];
      store.appState.config.sampleColumns.splice(idx, 1);
      store.appState.config.packages.forEach(p => delete p.samples[col]);
      renderConfigTable();
    });
  });
  table.querySelectorAll('.inp-pkg-name').forEach(inp => {
    inp.addEventListener('change', () => {
      store.appState.config.packages[Number(inp.getAttribute('data-pkg-idx'))].paket = inp.value.toUpperCase();
    });
  });
  table.querySelectorAll('.chk-pkg-sample').forEach(chk => {
    chk.addEventListener('change', () => {
      store.appState.config.packages[Number(chk.getAttribute('data-pkg-idx'))].samples[chk.getAttribute('data-col')] = chk.checked ? 1 : 0;
    });
  });
}