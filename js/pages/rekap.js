import { store } from '../config.js';
import { showAlert, downloadCSVFile } from '../utils.js';

export function getTemplate() {
  return `
    <section id="tab-rekap" class="tab-panel hidden space-y-4">
      <div class="bg-white rounded-2xl shadow-sm p-4 space-y-3">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 class="font-bold text-base text-slate-900" id="rekapTitleLabel">Total Sampel Terkolek (Rekap QC)</h2>
            <p class="text-xs text-slate-500" id="rekapSubtitleLabel">Menampilkan 0 peserta selesai QC</p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <select id="rekapPeriodFilter" class="border border-blue-300 rounded-lg px-3 py-1.5 text-xs font-bold bg-blue-50 text-blue-900">
              <option value="TODAY">Hari Ini Saja</option>
              <option value="ALL_DAYS">Total Selama MCU (Semua Hari)</option>
            </select>
            <button type="button" id="btnExportRekapCSV" class="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold">
              Export CSV
            </button>
          </div>
        </div>
        <div id="sampleSummaryCards" class="grid grid-cols-2 sm:grid-cols-4 gap-3"></div>
      </div>

      <div class="bg-white rounded-2xl shadow-sm p-4 overflow-x-auto">
        <table class="w-full text-left text-xs sm:text-sm">
          <thead id="theadRekap"></thead>
          <tbody id="tbodyRekap" class="divide-y"></tbody>
        </table>
      </div>
    </section>
  `;
}

export function init() {
  document.getElementById('rekapPeriodFilter').addEventListener('change', render);
  document.getElementById('btnExportRekapCSV').addEventListener('click', exportRekapCSV);
}

function getRekapQCByPeriod() {
  const { appState } = store;
  const cols = appState.config.sampleColumns || [];
  const paketMap = appState.config.paketMap || {};
  const period = document.getElementById('rekapPeriodFilter')?.value || 'TODAY';

  const totals = {};
  cols.forEach(c => totals[c] = 0);

  const sourceQC = (appState.qcList || []).filter(q => period === 'ALL_DAYS' ? true : (q.tglQC === appState.today));
  const rows = sourceQC.map(q => {
    const rawPaket = String(q.paket || 'A').trim().toUpperCase().replace(/^PAKET\s+/i, '');
    const pkgRules = paketMap[rawPaket] || {};
    const noteStr = String(q.note || '');
    const samples = {};

    cols.forEach(col => {
      const isReq = Number(pkgRules[col] || 0) === 1;
      const regexMinus = new RegExp('(^|\\s|,)-' + col.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\b|\\s|,|$)', 'i');
      const val = (isReq && !regexMinus.test(noteStr)) ? 1 : 0;
      samples[col] = val;
      totals[col] += val;
    });

    return { ...q, samples };
  });

  return { period, cols, totals, rows };
}

export function render() {
  const { appState } = store;
  if (!appState) return;
  const { period, cols, totals, rows } = getRekapQCByPeriod();

  document.getElementById('rekapTitleLabel').textContent = period === 'ALL_DAYS'
    ? `Total Sampel Terkolek — ${appState.currentProject?.namaProject || store.selectedProjectId} (Semua Hari)`
    : `Total Sampel Terkolek Hari Ini — ${appState.today}`;
  document.getElementById('rekapSubtitleLabel').textContent = `Menampilkan ${rows.length} peserta selesai QC`;

  document.getElementById('sampleSummaryCards').innerHTML = cols.map(c => `
    <div class="border rounded-xl p-3 bg-slate-50">
      <span class="text-xs text-slate-500 font-semibold block">${c}</span>
      <span class="text-2xl font-extrabold text-blue-700">${totals[c] ?? 0}</span>
    </div>
  `).join('');

  document.getElementById('theadRekap').innerHTML = `
    <tr class="bg-slate-100 text-xs uppercase">
      <th class="p-2">${period === 'ALL_DAYS' ? 'Tgl & Jam' : 'Jam'}</th>
      <th class="p-2">Nama</th><th class="p-2">Paket</th>
      ${cols.map(c => `<th class="p-2 text-center">${c}</th>`).join('')}
      <th class="p-2">NOTE_</th>
    </tr>
  `;

  document.getElementById('tbodyRekap').innerHTML = rows.map(r => `
    <tr>
      <td class="p-2 font-mono text-xs">${period === 'ALL_DAYS' ? `${r.tglQC} ${r.jamQC}` : r.jamQC}</td>
      <td class="p-2 font-semibold">${r.nama}</td>
      <td class="p-2 text-center font-bold">${r.paket}</td>
      ${cols.map(c => `<td class="p-2 text-center font-bold ${(r.samples[c] ?? 0) === 0 ? 'text-rose-500 bg-rose-50' : 'text-emerald-700'}">${r.samples[c] ?? 0}</td>`).join('')}
      <td class="p-2 text-xs font-semibold text-rose-700">${r.note || '-'}</td>
    </tr>
  `).join('') || `<tr><td colspan="${cols.length + 4}" class="p-4 text-center text-slate-400">Belum ada data QC pada periode ini.</td></tr>`;
}

function exportRekapCSV() {
  const { appState } = store;
  const { period, cols, totals, rows } = getRekapQCByPeriod();
  if (!rows.length) { showAlert('Belum ada data QC untuk diekspor.', 'bg-amber-100 text-amber-900'); return; }

  const safeCsvText = (val) => {
    let s = String(val || '').trim().replace(/"/g, '""');
    if (/^[=+\-@]/.test(s)) s = ' ' + s;
    return `"${s}"`;
  };

  const lines = [
    `Proyek MCU,${safeCsvText(appState.currentProject?.namaProject || store.selectedProjectId)}`,
    `Periode,${period === 'ALL_DAYS' ? 'Total Selama MCU' : appState.today}`,
    ``,
    ...cols.map(c => `${c},${totals[c] ?? 0}`),
    ``,
    ['id_QC', 'id_scanreg', 'Nomor', 'NIK', 'Nama', 'Paket', 'Lokasi', 'TglQC', 'JamQC', ...cols, 'NOTE'].join(','),
    ...rows.map(r => [r.id_QC, r.id_scanreg, r.nomor, safeCsvText(r.nik), safeCsvText(r.nama), r.paket, safeCsvText(r.lokasi), r.tglQC, r.jamQC, ...cols.map(c => r.samples[c] ?? 0), safeCsvText(r.note)].join(','))
  ];
  downloadCSVFile(`RekapSampel_${store.selectedProjectId}_${period === 'ALL_DAYS' ? 'SEMUA_HARI' : appState.today}.csv`, lines);
}