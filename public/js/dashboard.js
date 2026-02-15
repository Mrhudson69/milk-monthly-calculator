// ---- State ----
let currentSession = 'morning';
let currentFilter = { from: null, to: null };
let entriesData = [];

// ---- Init ----
document.addEventListener('DOMContentLoaded', () => {
  setDefaultDate();
  filterMonth(); // Load current month by default
});

function setDefaultDate() {
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('entryDate').value = today;
}

// ---- Session Toggle ----
function setSession(session) {
  currentSession = session;
  document.getElementById('btnMorning').classList.toggle('active', session === 'morning');
  document.getElementById('btnEvening').classList.toggle('active', session === 'evening');
}

// ---- Live Preview ----
const qtyInput = document.getElementById('qty');
const rateInput = document.getElementById('rate');
const preview = document.getElementById('preview');

function updatePreview() {
  const q = parseFloat(qtyInput.value) || 0;
  const r = parseFloat(rateInput.value) || 0;
  preview.textContent = 'Amount (राशि): ₹ ' + (q * r).toFixed(2);
}

qtyInput.addEventListener('input', updatePreview);
rateInput.addEventListener('input', updatePreview);

// Allow Enter key to submit entry
qtyInput.addEventListener('keypress', function(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    rateInput.focus(); // Move to rate input
  }
});

rateInput.addEventListener('keypress', function(e) {
  if (e.key === 'Enter') {
    e.preventDefault();
    addEntry(); // Submit the entry
  }
});

// ---- Add Entry ----
async function addEntry() {
  const date = document.getElementById('entryDate').value;
  const quantity = parseFloat(qtyInput.value);
  const rate = parseFloat(rateInput.value);

  if (!date) {
    alert('कृपया तारीख चुनें\nPlease select a date');
    return;
  }
  if (!quantity || quantity <= 0 || !rate || rate <= 0) {
    alert('कृपया मात्रा और रेट भरें\nPlease enter quantity and rate');
    return;
  }

  const btn = document.getElementById('btnAdd');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Adding...';

  try {
    console.log('Adding entry:', { date, session: currentSession, quantity, rate });
    const res = await apiFetch('/api/entries', {
      method: 'POST',
      body: JSON.stringify({ date, session: currentSession, quantity, rate }),
    });

    console.log('Response:', res);

    if (res && res.error) {
      console.error('Error adding entry:', res.error);
      alert('Error: ' + res.error);
    } else if (res && res._id) {
      // Clear inputs
      qtyInput.value = '';
      rateInput.value = '';
      updatePreview();

      // Auto-advance to next entry
      autoAdvanceToNextEntry();

      // Reload entries
      await loadEntries();

      // Focus on quantity input for quick entry
      qtyInput.focus();
    } else {
      console.error('Unexpected response:', res);
      alert('Unexpected response from server');
    }
  } catch (err) {
    console.error('Exception adding entry:', err);
    alert('Failed to add entry: ' + err.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = '+ Add Entry (एंट्री जोड़ें)';
  }
}

// ---- Auto Advance to Next Entry ----
function autoAdvanceToNextEntry() {
  const dateInput = document.getElementById('entryDate');
  const currentDate = new Date(dateInput.value);

  if (currentSession === 'morning') {
    // Switch to evening for the same date
    setSession('evening');
  } else {
    // Move to next day and switch to morning
    currentDate.setDate(currentDate.getDate() + 1);
    dateInput.value = currentDate.toISOString().split('T')[0];
    setSession('morning');
  }
}

// ---- Delete Entry ----
async function deleteEntry(id) {
  if (!confirm('Delete this entry?\nक्या आप यह एंट्री हटाना चाहते हैं?')) return;

  await apiFetch('/api/entries/' + id, { method: 'DELETE' });
  await loadEntries();
}

// ---- Date Range Filters ----
function setActiveFilter(btnId) {
  document.querySelectorAll('.filter-buttons button').forEach(b => b.classList.remove('active'));
  if (btnId) document.getElementById(btnId).classList.add('active');
  document.getElementById('customRange').classList.remove('show');
}

function filterDays(days) {
  setActiveFilter('f' + days);
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - days + 1);
  currentFilter.from = formatDate(from);
  currentFilter.to = formatDate(to);
  loadEntries();
}

function filterMonth() {
  setActiveFilter('fMonth');
  const now = new Date();
  const from = new Date(now.getFullYear(), now.getMonth(), 1);
  const to = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  currentFilter.from = formatDate(from);
  currentFilter.to = formatDate(to);
  loadEntries();
}

function showCustomFilter() {
  setActiveFilter('fCustom');
  document.getElementById('customRange').classList.add('show');
  // Pre-fill with current filter
  if (currentFilter.from) document.getElementById('filterFrom').value = currentFilter.from;
  if (currentFilter.to) document.getElementById('filterTo').value = currentFilter.to;
}

function applyCustomFilter() {
  const from = document.getElementById('filterFrom').value;
  const to = document.getElementById('filterTo').value;
  if (!from || !to) {
    alert('Please select both dates\nकृपया दोनों तारीखें चुनें');
    return;
  }
  currentFilter.from = from;
  currentFilter.to = to;
  loadEntries();
}

function formatDate(d) {
  return d.toISOString().split('T')[0];
}

// ---- Load & Render Entries ----
async function loadEntries() {
  let url = '/api/entries';
  if (currentFilter.from && currentFilter.to) {
    url += '?from=' + currentFilter.from + '&to=' + currentFilter.to;
  }

  const data = await apiFetch(url);
  if (!data) return;

  entriesData = data.entries || [];
  renderEntries(data);
}

function renderEntries(data) {
  const list = document.getElementById('entriesList');
  const countEl = document.getElementById('entryCount');
  const totalEl = document.getElementById('grandTotal');
  const qtyEl = document.getElementById('totalQty');

  countEl.textContent = data.count || 0;
  totalEl.textContent = (data.grandTotal || 0).toFixed(2);
  qtyEl.textContent = (data.totalQuantity || 0).toFixed(2);

  if (!data.entries || data.entries.length === 0) {
    list.innerHTML = '<div class="no-entries">No entries yet (कोई एंट्री नहीं)</div>';
    return;
  }

  let html = '';
  let lastDate = '';

  data.entries.forEach(function (e) {
    const entryDate = new Date(e.date).toLocaleDateString('hi-IN', {
      day: '2-digit', month: 'short', year: 'numeric'
    });

    // Date group header
    if (entryDate !== lastDate) {
      html += '<div class="entry-date-header">' + entryDate + '</div>';
      lastDate = entryDate;
    }

    const sessionLabel = e.session === 'morning' ? '☀️ सुबह' : '🌙 शाम';
    const sessionClass = e.session;

    html += '<div class="entry-card">' +
      '<div class="entry-info">' +
        '<div><span class="session-badge ' + sessionClass + '">' + sessionLabel + '</span></div>' +
        '<div><div class="label">मात्रा (L)</div><div class="value">' + e.quantity.toFixed(2) + '</div></div>' +
        '<div><div class="label">रेट (₹)</div><div class="value">' + e.rate.toFixed(2) + '</div></div>' +
        '<div class="amt"><div class="label">राशि (₹)</div><div class="value">' + e.amount.toFixed(2) + '</div></div>' +
      '</div>' +
      '<button class="btn-delete no-print" onclick="deleteEntry(\'' + e._id + '\')">हटाएँ</button>' +
    '</div>';
  });

  list.innerHTML = html;
}

// ---- PDF Download ----
function downloadPDF() {
  if (!entriesData || entriesData.length === 0) {
    alert('कोई एंट्री नहीं है!\nNo entries to download!');
    return;
  }
  const now = new Date();
  const dateStr = now.toLocaleDateString('hi-IN', { day: '2-digit', month: 'long', year: 'numeric' })
    + ' | ' + now.toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
  document.getElementById('printDate').textContent = 'Date: ' + dateStr;
  document.getElementById('printUser').textContent = 'Period: ' + currentFilter.from + ' to ' + currentFilter.to;

  // Show print header, hide app header
  document.querySelector('.print-header-bar').style.display = 'block';
  window.print();
  document.querySelector('.print-header-bar').style.display = 'none';
}

// ---- Share Report ----
async function shareReport() {
  if (!entriesData || entriesData.length === 0) {
    alert('कोई एंट्री नहीं है!\nNo entries to share!');
    return;
  }

  const total = document.getElementById('grandTotal').textContent;
  const totalQty = document.getElementById('totalQty').textContent;
  const period = currentFilter.from + ' to ' + currentFilter.to;

  const text = '🥛 Milk Report (दूध रिपोर्ट)\n' +
    '📅 Period: ' + period + '\n' +
    '🥛 Total Milk: ' + totalQty + ' L\n' +
    '💰 Grand Total: ₹' + total + '\n' +
    '---\n' +
    entriesData.map(function(e) {
      const d = new Date(e.date).toLocaleDateString('hi-IN', { day: '2-digit', month: 'short' });
      const s = e.session === 'morning' ? 'सुबह' : 'शाम';
      return d + ' ' + s + ': ' + e.quantity.toFixed(2) + 'L × ₹' + e.rate.toFixed(2) + ' = ₹' + e.amount.toFixed(2);
    }).join('\n');

  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Milk Report',
        text: text,
      });
    } catch (err) {
      // User cancelled share — ignore
    }
  } else {
    // Fallback: copy to clipboard
    try {
      await navigator.clipboard.writeText(text);
      alert('Report copied to clipboard!\nरिपोर्ट कॉपी हो गई!');
    } catch (err) {
      // Final fallback
      prompt('Copy this report:', text);
    }
  }
}

