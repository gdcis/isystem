import { store } from '../config.js';
import { postGAS } from '../api.js';
import { showAlert } from '../utils.js';

export function getTemplate() {
  return `
    <section id="tab-sudah-qc" class="tab-panel hidden space-y-3">
      <div class="bg-white rounded-2xl shadow-sm p-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 class="font-bold text-base text-slate-800">Daftar Peserta Sudah Scan QC Kembali (QC_)</h2>
            <p class="text-xs text-slate-500" id="countSudahQCLabel">Menampilkan 0 peserta</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <select id="filterTglSudahQC" class="border rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-slate-50">
              <option value="ALL">Semua Tanggal</option>
              <option value="TODAY">Hari Ini Saja</option>
            </select>
            <input type="text" id="searchSudahQC" placeholder="Cari Nama / NIK / ID QC / Lokasi..." class="border rounded-lg px-3 py-1.5 text-sm w-full sm:w-64">
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="bg-slate-100 text-slate-600 text-xs uppercase">
                <th class="p-2.5">ID QC / Reg</th><th class="p-2.5">No / NIK</th><th class="p-2.5">Nama Peserta</th>
                <th class="p-2.5">Tgl & Jam QC</th><th class="p-2.5">Lokasi / Paket</th><th class="p-2.5">NOTE_ QC</th>
              </tr>
            </thead>
            <tbody id="tbodySudahQC" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

export function init() {
  document.getElementById('filterTglSudahQC').addEventListener('change', render);
  document.getElementById('searchSudahQC').addEventListener('input', render);
}

export function render() {
  const { appState, currentUser } = store;
  if (!appState) return;
  const q = (document.getElementById('searchSudahQC').value || '').toLowerCase();
  const tglFilter = document.getElementById('filterTglSudahQC').value;

  const rows = (appState.qcList || []).filter(r => {
    const matchTgl = tglFilter === 'ALL' || r.tglQC === appState.today;
    const matchText = String(r.nama).toLowerCase().includes(q) || String(r.nik).toLowerCase().includes(q) ||
      String(r.nomor).toLowerCase().includes(q) || String(r.id_QC).toLowerCase().includes(q);
    return matchTgl && matchText;
  });

  document.getElementById('countSudahQCLabel').textContent = `Menampilkan ${rows.length} dari ${appState.qcList.length} data QC_`;
  const tbody = document.getElementById('tbodySudahQC');
  tbody.innerHTML = rows.slice(0, 150).map(r => `
    <tr class="hover:bg-slate-50">
      <td class="p-2.5 font-mono text-xs"><strong class="text-emerald-700">${r.id_QC}</strong><span class="block text-[11px] text-slate-400">Reg: ${r.id_scanreg}</span></td>
      <td class="p-2.5 font-mono text-xs">${r.nomor} <span class="block text-slate-400">${r.nik || '-'}</span></td>
      <td class="p-2.5 font-semibold text-slate-900">${r.nama}</td>
      <td class="p-2.5 text-xs">${r.tglQC} <span class="block font-mono text-slate-500">${r.jamQC || ''}</span></td>
      <td class="p-2.5 text-xs">${r.lokasi || '-'} <span class="block font-bold text-indigo-700">Paket ${r.paket}</span></td>
      <td class="p-2.5 text-xs">
        <div class="flex items-center justify-between gap-2">
          <div>
            <span class="px-2 py-0.5 rounded text-[10px] font-bold ${r.qcStatus === 'Not Completed' ? 'bg-amber-100 text-amber-800' : 'bg-emerald-100 text-emerald-800'}">${r.qcStatus || 'Completed'}</span>
            <span class="font-semibold ${r.note ? 'text-rose-700' : 'text-emerald-700'}">${r.note || 'Lengkap'}</span>
          </div>
          <button type="button" data-idqc="${r.id_QC}" data-nama="${r.nama}" data-note="${r.note || ''}"
            class="btn-revisi-qc px-2 py-1 rounded bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold">Revisi</button>
        </div>
      </td>
    </tr>
  `).join('');

  tbody.querySelectorAll('.btn-revisi-qc').forEach(btn => {
    btn.addEventListener('click', async () => {
      const updated = prompt(`Revisi NOTE_ QC untuk ${btn.getAttribute('data-nama')}:`, btn.getAttribute('data-note'));
      if (updated === null) return;
      showAlert('Menyimpan revisi NOTE_ QC...', 'bg-slate-200 text-slate-800');
      await postGAS({ action: 'updateQCNote', idQC: btn.getAttribute('data-idqc'), note: updated, petugas: currentUser.nama });
    });
  });
}
