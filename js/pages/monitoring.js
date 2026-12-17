import { store } from '../config.js';
import * as scanPage from './scan.js';

let helpers = {};

export function getTemplate() {
  return `
    <section id="tab-belum-mcu" class="tab-panel hidden space-y-3">
      <div class="bg-white rounded-2xl shadow-sm p-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <h2 class="font-bold text-base">Daftar Peserta BELUM_MCU</h2>
          <div class="flex gap-2">
            <input type="text" id="searchBelumMCU" placeholder="Cari Nama / NIK / Lokasi..." class="border rounded-lg px-3 py-1.5 text-sm">
            <button type="button" id="btnOpenNewFromBelum" class="bg-emerald-600 text-white px-3 py-1.5 rounded-lg text-xs font-bold">+ Peserta Baru</button>
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead><tr class="bg-slate-100 text-xs uppercase"><th class="p-2">No</th><th class="p-2">NIK</th><th class="p-2">Nama</th><th class="p-2">Tgl Lahir</th><th class="p-2">Lokasi</th><th class="p-2">Paket</th><th class="p-2 text-right">Aksi</th></tr></thead>
            <tbody id="tbodyBelumMCU" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>

    <section id="tab-qc-belum" class="tab-panel hidden space-y-3">
      <div class="bg-white rounded-2xl shadow-sm p-4">
        <div class="flex justify-between items-center mb-3">
          <h2 class="font-bold text-base">Daftar QC_BELUM_KEMBALI</h2>
          <input type="text" id="searchQCBelum" placeholder="Cari Nama / ID Reg..." class="border rounded-lg px-3 py-1.5 text-sm">
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead><tr class="bg-slate-100 text-xs uppercase"><th class="p-2">ID Reg</th><th class="p-2">No / NIK</th><th class="p-2">Nama</th><th class="p-2">Status</th><th class="p-2">Lokasi</th><th class="p-2 text-right">Aksi</th></tr></thead>
            <tbody id="tbodyQCBelum" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

export function init(appHelpers) {
  helpers = appHelpers;
  document.getElementById('searchBelumMCU').addEventListener('input', renderBelumMCU);
  document.getElementById('searchQCBelum').addEventListener('input', renderQCBelum);
  document.getElementById('btnOpenNewFromBelum').addEventListener('click', () => helpers.openNewParticipantModal());
}

export function render() {
  if (!store.appState) return;
  renderBelumMCU();
  renderQCBelum();
}

function renderBelumMCU() {
  const { appState } = store;
  const q = (document.getElementById('searchBelumMCU').value || '').toLowerCase();
  const rows = (appState.belumMCU || []).filter(i =>
    String(i.nama).toLowerCase().includes(q) || String(i.nik).toLowerCase().includes(q) || String(i.lokasi).toLowerCase().includes(q)
  );
  const tbody = document.getElementById('tbodyBelumMCU');
  tbody.innerHTML = rows.slice(0, 100).map((r, idx) => `
    <tr>
      <td class="p-2 font-mono text-xs">${r.nomor}</td><td class="p-2 font-mono text-xs">${r.nik}</td>
      <td class="p-2 font-semibold">${r.nama}</td><td class="p-2 text-xs">${r.tglLahir || '-'}</td>
      <td class="p-2 text-xs">${r.lokasi}</td><td class="p-2 font-bold">${r.paket}</td>
      <td class="p-2 text-right"><button type="button" data-idx="${idx}" class="btn-pick-belum bg-blue-600 text-white px-2.5 py-1 rounded text-xs font-semibold">Pilih & Verifikasi</button></td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-pick-belum').forEach(btn => {
    btn.addEventListener('click', () => {
      const kary = rows[Number(btn.getAttribute('data-idx'))];
      helpers.switchTab('scan');
      scanPage.setScanMode('reg');
      scanPage.selectParticipantForReg(kary);
    });
  });
}

function renderQCBelum() {
  const { appState } = store;
  const q = (document.getElementById('searchQCBelum').value || '').toLowerCase();
  const rows = (appState.qcBelumKembali || []).filter(i =>
    String(i.nama).toLowerCase().includes(q) || String(i.id_scanreg).toLowerCase().includes(q)
  );
  const tbody = document.getElementById('tbodyQCBelum');
  tbody.innerHTML = rows.slice(0, 100).map((r, idx) => `
    <tr>
      <td class="p-2 font-mono text-xs text-indigo-700 font-bold">${r.id_scanreg}</td><td class="p-2 font-mono text-xs">${r.nomor} / ${r.nik}</td>
      <td class="p-2 font-semibold">${r.nama}</td><td class="p-2 text-xs">${r.statusMCU}</td><td class="p-2 text-xs">${r.lokasi}</td>
      <td class="p-2 text-right"><button type="button" data-idx="${idx}" class="btn-pick-qcbelum bg-indigo-600 text-white px-2.5 py-1 rounded text-xs font-semibold">Proses QC</button></td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-pick-qcbelum').forEach(btn => {
    btn.addEventListener('click', () => {
      const reg = rows[Number(btn.getAttribute('data-idx'))];
      helpers.switchTab('scan');
      scanPage.setScanMode('qc');
      scanPage.selectParticipantForQC(reg);
    });
  });
}