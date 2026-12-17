import { store } from '../config.js';
import { postGAS } from '../api.js';
import { formatDisplayDateDMMMYYYY } from '../utils.js';

export function getTemplate() {
  return `
    <section id="tab-sudah-reg" class="tab-panel hidden space-y-3">
      <div class="bg-white rounded-2xl shadow-sm p-4">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h2 class="font-bold text-base text-slate-800">Daftar Peserta Sudah ScanREG_ & Transaksi Klinik</h2>
            <p class="text-xs text-slate-500" id="countSudahRegLabel">Menampilkan 0 peserta</p>
          </div>
          <div class="flex flex-wrap gap-2">
            <select id="filterKlinikSudahReg" class="border rounded-lg px-2.5 py-1.5 text-xs font-bold bg-blue-50 text-blue-900">
              <option value="ALL">Semua Status Klinik</option>
              <option value="BELUM_KLINIK">Belum Transaksi Klinik</option>
              <option value="SUDAH_KLINIK">Sudah Transaksi Klinik</option>
            </select>
            <select id="filterTglSudahReg" class="border rounded-lg px-2.5 py-1.5 text-xs font-semibold bg-slate-50">
              <option value="ALL">Semua Tanggal</option>
              <option value="TODAY">Hari Ini Saja</option>
            </select>
            <input type="text" id="searchSudahReg" placeholder="Cari Nama / NIK / No.Reg / ID Reg..." class="border rounded-lg px-3 py-1.5 text-sm w-full sm:w-64">
          </div>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="bg-slate-100 text-slate-600 text-xs uppercase">
                <th class="p-2.5">ID Reg</th><th class="p-2.5">No. Reg</th><th class="p-2.5">No / NIK</th>
                <th class="p-2.5">Nama Peserta</th><th class="p-2.5">Tgl & Jam</th><th class="p-2.5">Lokasi / Paket</th>
                <th class="p-2.5">StatusMCU & Ket</th><th class="p-2.5 text-center">Status QC</th><th class="p-2.5 text-right">Transaksi Klinik</th>
              </tr>
            </thead>
            <tbody id="tbodySudahReg" class="divide-y"></tbody>
          </table>
        </div>
      </div>
    </section>
  `;
}

export function init() {
  document.getElementById('filterKlinikSudahReg').addEventListener('change', render);
  document.getElementById('filterTglSudahReg').addEventListener('change', render);
  document.getElementById('searchSudahReg').addEventListener('input', render);
}

export function render() {
  const { appState, currentUser } = store;
  if (!appState) return;
  const q = (document.getElementById('searchSudahReg').value || '').toLowerCase();
  const tglFilter = document.getElementById('filterTglSudahReg').value;
  const klinikFilter = document.getElementById('filterKlinikSudahReg').value;

  const rows = (appState.regList || []).filter(r => {
    const isDoneKlinik = /\[TRANSAKSI KLINIK:.*?\]/i.test(String(r.keterangan || ''));
    const matchKlinik = klinikFilter === 'ALL' || (klinikFilter === 'BELUM_KLINIK' && !isDoneKlinik) || (klinikFilter === 'SUDAH_KLINIK' && isDoneKlinik);
    const matchTgl = tglFilter === 'ALL' || r.tglMCU === appState.today;
    const matchText = String(r.nama).toLowerCase().includes(q) || String(r.nik).toLowerCase().includes(q) ||
      String(r.nomor).toLowerCase().includes(q) || String(r.noReg || '').toLowerCase().includes(q) ||
      String(r.id_scanreg).toLowerCase().includes(q);
    return matchKlinik && matchTgl && matchText;
  });

  document.getElementById('countSudahRegLabel').textContent = `Menampilkan ${rows.length} dari ${appState.regList.length} data ScanREG_`;
  const tbody = document.getElementById('tbodySudahReg');
  tbody.innerHTML = rows.slice(0, 150).map(r => {
    const ketStr = String(r.keterangan || '');
    const matchTag = ketStr.match(/\[TRANSAKSI KLINIK:\s*(.*?)\]/i);
    const isDoneKlinik = Boolean(matchTag);
    const cleanKet = ketStr.replace(/\[TRANSAKSI KLINIK:.*?\]/gi, '').trim();

    return `
      <tr class="${isDoneKlinik ? 'bg-emerald-50/40' : 'hover:bg-slate-50'}">
        <td class="p-2.5 font-mono text-xs font-bold text-blue-700">${r.id_scanreg}</td>
        <td class="p-2.5 font-mono text-xs font-extrabold text-indigo-800">${r.noReg || '-'}</td>
        <td class="p-2.5 font-mono text-xs">${r.nomor} <span class="block text-slate-400">${r.nik || '-'}</span></td>
        <td class="p-2.5 font-semibold text-slate-900">${r.nama}<span class="block text-[11px] font-normal text-slate-400">TTL: ${formatDisplayDateDMMMYYYY(r.tglLahir) || '-'} | JK: ${r.jk || '-'}</span></td>
        <td class="p-2.5 text-xs">${r.tglMCU} <span class="block font-mono text-slate-500">${r.jamReg || ''}</span></td>
        <td class="p-2.5 text-xs">${r.lokasi || '-'} <span class="block font-bold text-blue-700">Paket ${r.paket}</span></td>
        <td class="p-2.5 text-xs"><span class="px-2 py-0.5 rounded font-semibold bg-blue-100 text-blue-800">${r.statusMCU}</span>${cleanKet ? `<span class="block text-[11px] text-slate-500 mt-0.5">${cleanKet}</span>` : ''}</td>
        <td class="p-2.5 text-center">${r.sudahQC ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">Sudah QC</span>' : '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-700">Belum QC</span>'}</td>
        <td class="p-2.5 text-right whitespace-nowrap">
          ${isDoneKlinik
            ? `<span class="px-2 py-1 rounded bg-emerald-100 text-emerald-800 text-xs font-bold">✓ Sudah (${matchTag[1]})</span> <button type="button" data-id="${r.id_scanreg}" data-cancel="1" class="btn-klinik-toggle text-[11px] text-rose-600 underline ml-1">Batal</button>`
            : `<button type="button" data-id="${r.id_scanreg}" data-cancel="0" class="btn-klinik-toggle bg-blue-700 hover:bg-blue-800 text-white px-3 py-1.5 rounded-lg text-xs font-bold">Proses Klinik</button>`}
        </td>
      </tr>
    `;
  }).join('');

  tbody.querySelectorAll('.btn-klinik-toggle').forEach(btn => {
    btn.addEventListener('click', async () => {
      await postGAS({
        action: 'markTransaksiKlinik',
        id_scanreg: btn.getAttribute('data-id'),
        petugas: currentUser.nama,
        cancel: btn.getAttribute('data-cancel') === '1'
      });
    });
  });
}