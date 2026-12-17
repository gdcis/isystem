import { store } from './config.js';

let alertTimeoutId = null;

export function showAlert(msg, cls, autoHideMs = 6000) {
  const box = document.getElementById('alertBox');
  const msgEl = document.getElementById('alertMessage');
  if (!box) return;

  if (msgEl) msgEl.textContent = msg;
  else box.textContent = msg;

  box.className = `p-3 rounded-xl text-sm font-semibold shadow-sm flex items-start justify-between gap-3 ${cls}`;
  box.classList.remove('hidden');

  if (alertTimeoutId) clearTimeout(alertTimeoutId);
  if (autoHideMs > 0) {
    alertTimeoutId = setTimeout(hideAlert, autoHideMs);
  }
}

export function hideAlert() {
  const box = document.getElementById('alertBox');
  if (box && !box.classList.contains('hidden')) {
    box.classList.add('hidden');
  }
  if (alertTimeoutId) {
    clearTimeout(alertTimeoutId);
    alertTimeoutId = null;
  }
}

export function formatDisplayDateDMMMYYYY(val) {
  const s = String(val || '').trim();
  if (!s) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const isoMatch = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const year = isoMatch[1];
    const monthIdx = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    if (monthIdx >= 0 && monthIdx < 12) return `${day}-${months[monthIdx]}-${year}`;
  }
  return s;
}

export function isSampleMarkedMissingInQC(idScanreg, jenisSampel) {
  const appState = store.appState;
  if (!appState || !Array.isArray(appState.qcList)) return false;
  const qcRecord = appState.qcList.find(q => String(q.id_scanreg).trim() === String(idScanreg).trim());
  if (!qcRecord || !qcRecord.note) return false;
  const regexMinus = new RegExp('(^|\\s|,)-' + jenisSampel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\b|\\s|,|$)', 'i');
  return regexMinus.test(String(qcRecord.note));
}

export function downloadCSVFile(filename, lines) {
  const blob = new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.style.display = 'none';
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function printHTMLDocument(htmlContent) {
  let printFrame = document.getElementById('hiddenPrintFrame');
  if (!printFrame) {
    printFrame = document.createElement('iframe');
    printFrame.id = 'hiddenPrintFrame';
    printFrame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
    document.body.appendChild(printFrame);
  }
  const doc = printFrame.contentWindow.document;
  doc.open();
  doc.write(htmlContent);
  doc.close();
  setTimeout(() => {
    printFrame.contentWindow.focus();
    printFrame.contentWindow.print();
  }, 300);
}