const STORAGE_KEY = 'vp_attendance_complete_v10';

    let appState = {
      companyName: 'Vp Attendance Card',
      companyAddress: 'Ganeshpuri (Bhiluda) Sagwara, Dungarpur (Raj) 314031',
      currentMonth: '',
      monthsData: {},
      activeWorkerId: 'w1',
      workers: [
        { id: 'w1', code: '10', name: 'Gauri Shankar Katara', address: '', customRate: '' },
        { id: 'w2', code: '11', name: 'Ramesh Kumar', address: '', customRate: '' },
        { id: 'w3', code: '12', name: 'Suresh Bhai', address: '', customRate: '' }
      ]
    };

    function initializeApp() {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        try {
          appState = { ...appState, ...JSON.parse(saved) };
        } catch (e) {
          console.error('Parse error:', e);
        }
      }

      if (!appState.monthsData || typeof appState.monthsData !== 'object') {
        appState.monthsData = {};
      }

      const now = new Date();
      const yyyy = now.getFullYear();
      const mm = String(now.getMonth() + 1).padStart(2, '0');

      if (!appState.currentMonth) {
        appState.currentMonth = `${yyyy}-${mm}`;
      }

      if (!appState.workers || appState.workers.length === 0) {
        appState.workers = [
          { id: 'w1', code: '10', name: 'Gauri Shankar Katara', address: '', customRate: '' }
        ];
      }

      if (!appState.activeWorkerId || !appState.workers.some(w => w.id === appState.activeWorkerId)) {
        appState.activeWorkerId = appState.workers[0].id;
      }

      document.getElementById('companyName').innerText = appState.companyName;
      document.getElementById('companyAddress').innerText = appState.companyAddress;
      document.getElementById('multiCompanyName').innerText = appState.companyName;
      document.getElementById('multiCompanyAddress').innerText = appState.companyAddress;
      document.getElementById('monthPicker').value = appState.currentMonth;

      pruneOldMonthsToThree();
      updateWatermark();
      renderSingleCard();
      renderMultiCard();
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initializeApp, { once: true });
    } else {
      initializeApp();
    }

    function toggleAppMenu() {
      const menu = document.getElementById('appMenu');
      const backdrop = document.getElementById('appMenuBackdrop');
      const toggle = document.getElementById('appMenuToggle');
      const willOpen = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !willOpen);
      backdrop.classList.toggle('hidden', !willOpen);
      menu.setAttribute('aria-hidden', String(!willOpen));
      toggle.setAttribute('aria-expanded', String(willOpen));
      toggle.setAttribute('aria-label', willOpen ? 'मेनू बंद करें' : 'मेनू खोलें');
      document.body.classList.toggle('menu-open', willOpen);
    }

    function closeAppMenu() {
      const menu = document.getElementById('appMenu');
      if (menu.classList.contains('hidden')) return;
      menu.classList.add('hidden');
      document.getElementById('appMenuBackdrop').classList.add('hidden');
      menu.setAttribute('aria-hidden', 'true');
      document.getElementById('appMenuToggle').setAttribute('aria-expanded', 'false');
      document.getElementById('appMenuToggle').setAttribute('aria-label', 'मेनू खोलें');
      document.body.classList.remove('menu-open');
    }

    function runMenuAction(action) {
      closeAppMenu();
      switch (action) {
        case 'single':
          switchView('single');
          break;
        case 'multi':
          switchView('multi');
          break;
        case 'workers':
          switchView('multi');
          if (document.getElementById('multiEditHideBox').classList.contains('hidden')) {
            toggleMultiEditBox();
          }
          break;
        case 'settings':
          switchView('multi');
          if (document.getElementById('topPanel').classList.contains('hidden')) {
            toggleTopPanel();
          }
          break;
        case 'single-calculation':
          switchView('single');
          if (document.getElementById('calcBox').classList.contains('hidden')) {
            toggleCalculation();
          }
          break;
        case 'multi-calculation':
          switchView('multi');
          if (document.getElementById('multiCalcBox').classList.contains('hidden')) {
            toggleMultiCalculation();
          }
          break;
        case 'single-pdf':
          switchView('single');
          printSingleAttendancePdf();
          break;
        case 'multi-pdf':
          switchView('multi');
          printMultiAttendancePdf();
          break;
        case 'drive':
          saveToGoogleDriveAuto();
          break;
        case 'gmail':
          saveToGoogleGmail();
          break;
        case 'download-backup':
          exportChromeBackup();
          break;
        case 'restore':
          document.getElementById('importInput').click();
          break;
        case 'reset-worker':
          switchView('single');
          resetSingleWorkerMonth();
          break;
        case 'reset-all':
          switchView('multi');
          resetAllWorkersMonth();
          break;
      }
    }

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeAppMenu();
    });

    /* ================= VIEW SWITCHING (SINGLE vs MULTI) ================= */
    function switchView(view) {
      const singleView = document.getElementById('singleCardView');
      const multiView = document.getElementById('multiCardView');
      if (view === 'multi') {
        singleView.classList.add('hidden');
        multiView.classList.remove('hidden');
        document.getElementById('multiCompanyName').innerText = appState.companyName;
        document.getElementById('multiCompanyAddress').innerText = appState.companyAddress;
        renderMultiCard();
      } else {
        multiView.classList.add('hidden');
        singleView.classList.remove('hidden');
        document.getElementById('companyName').innerText = appState.companyName;
        document.getElementById('companyAddress').innerText = appState.companyAddress;
        renderSingleCard();
      }
    }

    function updateWatermark() {
      const name = (appState.companyName || 'VA').trim();
      const words = name.split(/\s+/).filter(Boolean);
      let initials = 'VA';
      if (words.length >= 2) {
        initials = (words[0][0] + words[1][0]).toUpperCase();
      } else if (words.length === 1 && words[0].length >= 2) {
        initials = words[0].substring(0, 2).toUpperCase();
      }
      document.getElementById('watermarkLogo').innerText = initials;
      document.getElementById('watermarkLogoMulti').innerText = initials;
    }

    function saveCompanyMeta() {
      appState.companyName = document.getElementById('companyName').innerText.trim();
      appState.companyAddress = document.getElementById('companyAddress').innerText.trim();
      document.getElementById('multiCompanyName').innerText = appState.companyName;
      document.getElementById('multiCompanyAddress').innerText = appState.companyAddress;
      updateWatermark();
      persistData();
    }

    function syncCompanyFromMulti() {
      appState.companyName = document.getElementById('multiCompanyName').innerText.trim();
      appState.companyAddress = document.getElementById('multiCompanyAddress').innerText.trim();
      document.getElementById('companyName').innerText = appState.companyName;
      document.getElementById('companyAddress').innerText = appState.companyAddress;
      updateWatermark();
      persistData();
    }

    function ensureMonthStore(monthVal) {
      if (!appState.monthsData || typeof appState.monthsData !== 'object') {
        appState.monthsData = {};
      }
      if (!appState.monthsData[monthVal]) {
        appState.monthsData[monthVal] = { dailyRate: '', otRate: '', workersDays: {} };
      }
      if (!appState.monthsData[monthVal].workersDays) {
        appState.monthsData[monthVal].workersDays = {};
      }
      appState.workers.forEach(w => {
        if (!appState.monthsData[monthVal].workersDays[w.id]) {
          appState.monthsData[monthVal].workersDays[w.id] = {};
        }
      });
    }

    function getActiveWorker() {
      return appState.workers.find(w => w.id === appState.activeWorkerId) || appState.workers[0];
    }

    function handleMonthChange() {
      appState.currentMonth = document.getElementById('monthPicker').value;
      renderSingleCard();
      renderMultiCard();
      persistData();
    }

    /* ================= WORKER SWITCHING ARROWS & EDIT HIDE SECTION ================= */
    function stepWorker(dir) {
      if (appState.workers.length === 0) return;
      const idx = appState.workers.findIndex(w => w.id === appState.activeWorkerId);
      let nextIdx = idx + dir;
      if (nextIdx < 0) nextIdx = appState.workers.length - 1;
      if (nextIdx >= appState.workers.length) nextIdx = 0;
      appState.activeWorkerId = appState.workers[nextIdx].id;
      renderSingleCard();
      renderMultiCard();
      persistData();
    }

    function selectWorkerById(id) {
      if (!id) return;
      appState.activeWorkerId = id;
      renderSingleCard();
      renderMultiCard();
      persistData();
    }

    function handleSingleSearch(q) {
      const term = q.trim().toLowerCase();
      if (!term) return;
      const exact = appState.workers.find(w => w.code && w.code.toLowerCase() === term);
      const partial = appState.workers.find(w =>
        (w.code && w.code.toLowerCase().includes(term)) ||
        (w.name && w.name.toLowerCase().includes(term))
      );
      const match = exact || partial;
      if (match && match.id !== appState.activeWorkerId) {
        appState.activeWorkerId = match.id;
        renderSingleCard();
        renderMultiCard();
        persistData();
      }
    }

    function updateCurrentWorkerField(field, value) {
      const w = getActiveWorker();
      if (!w) return;
      w[field] = String(value);

      if (field === 'name') {
        const nameEl = document.getElementById('workerName');
        if (nameEl) nameEl.innerText = w.name;
      } else if (field === 'code') {
        const codeEl = document.getElementById('workerId');
        if (codeEl) codeEl.innerText = w.code;
      } else if (field === 'address') {
        const addrEl = document.getElementById('workerAddress');
        if (addrEl) addrEl.innerText = w.address;
      }
      populateSingleWorkerSelect();
      calculateSingleTotals();
      renderMultiCard();
      persistData();
    }

    function populateSingleWorkerSelect() {
      const sel = document.getElementById('singleWorkerSelect');
      if (!sel) return;
      sel.innerHTML = '';
      appState.workers.forEach(w => {
        const opt = document.createElement('option');
        opt.value = w.id;
        opt.textContent = `[${w.code || '-'}] ${w.name || 'Worker'}`;
        if (w.id === appState.activeWorkerId) opt.selected = true;
        sel.appendChild(opt);
      });
      document.getElementById('singleTotalWorkersCount').innerText = appState.workers.length;
    }

    function addNewWorker() {
      const nextCode = String(appState.workers.length + 10);
      const newId = 'w_' + Date.now();
      appState.workers.push({
        id: newId,
        code: nextCode,
        name: 'New Worker ' + (appState.workers.length + 1),
        address: '',
        customRate: ''
      });
      appState.activeWorkerId = newId;
      renderSingleCard();
      renderMultiCard();
      persistData();
    }

    function removeCurrentWorker() {
      if (appState.workers.length <= 1) {
        alert('कम से कम 1 वर्कर होना ज़रूरी है।');
        return;
      }
      const w = getActiveWorker();
      if (!w) return;
      if (confirm(`क्या आप "${w.name}" (ID: ${w.code}) को हटाना चाहते हैं?`)) {
        appState.workers = appState.workers.filter(item => item.id !== w.id);
        appState.activeWorkerId = appState.workers[0].id;
        renderSingleCard();
        renderMultiCard();
        persistData();
      }
    }

    function toggleSingleEditBox() {
      const box = document.getElementById('singleEditHideBox');
      if (!box) return;
      const willShow = box.classList.contains('hidden');
      box.classList.toggle('hidden', !willShow);
      box.style.display = willShow ? 'block' : 'none';
      if (willShow) {
        populateSingleWorkerSelect();
        const w = getActiveWorker();
        if (w) {
          document.getElementById('editWorkerNameInput').value = w.name || '';
          document.getElementById('editWorkerCodeInput').value = w.code || '';
          document.getElementById('editWorkerRate').value = w.customRate || '';
          document.getElementById('editWorkerAddr').value = w.address || '';
        }
      }
      const lbl = document.getElementById('singleEditToggleLbl');
      if (lbl) lbl.innerText = willShow ? '🔼 Hide Edit Section' : '✏️ Edit Section';
    }

    function toggleMultiEditBox() {
      const box = document.getElementById('multiEditHideBox');
      if (!box) return;
      const willShow = box.classList.contains('hidden');
      box.classList.toggle('hidden', !willShow);
      box.style.display = willShow ? 'block' : 'none';
      const lbl = document.getElementById('multiEditToggleLbl');
      if (lbl) lbl.innerText = willShow ? '🔼 Hide Edit Section' : '✏️ Edit Section';
    }

    function toggleCalculation() {
      const box = document.getElementById('calcBox');
      box.classList.toggle('hidden');
      document.getElementById('calcToggleLbl').innerText = box.classList.contains('hidden')
        ? '👁️ Show Calculation'
        : '🙈 Hide Calculation';
    }

    function toggleMultiCalculation() {
      const box = document.getElementById('multiCalcBox');
      box.classList.toggle('hidden');
      document.getElementById('multiCalcToggleLbl').innerText = box.classList.contains('hidden')
        ? '👁️ Show Calculation'
        : '🙈 Hide Calculation';
    }

    /* ================= RENDER SINGLE ATTENDANCE CARD ================= */
    function renderSingleCard() {
      const monthVal = appState.currentMonth;
      if (!monthVal) return;
      ensureMonthStore(monthVal);

      const [year, month] = monthVal.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      document.getElementById('displayMonthYear').innerText = `${monthNames[month - 1]} ${year}`;

      const mData = appState.monthsData[monthVal];
      document.getElementById('dailyRate').value = mData.dailyRate || '';
      document.getElementById('otRate').value = mData.otRate || '';

      const activeWorker = getActiveWorker();
      document.getElementById('workerName').innerText = activeWorker.name || '';
      document.getElementById('workerId').innerText = activeWorker.code || '';
      document.getElementById('workerAddress').innerText = activeWorker.address || '';
      const nameInp = document.getElementById('editWorkerNameInput');
      const codeInp = document.getElementById('editWorkerCodeInput');
      if (nameInp && document.activeElement !== nameInp) nameInp.value = activeWorker.name || '';
      if (codeInp && document.activeElement !== codeInp) codeInp.value = activeWorker.code || '';
      const rateInp = document.getElementById('editWorkerRate');
      const addrInp = document.getElementById('editWorkerAddr');
      if (rateInp && document.activeElement !== rateInp) rateInp.value = activeWorker.customRate || '';
      if (addrInp && document.activeElement !== addrInp) addrInp.value = activeWorker.address || '';

      populateSingleWorkerSelect();

      const wDays = (mData.workersDays && mData.workersDays[activeWorker.id]) || {};
      const tbody = document.getElementById('attendanceBody');
      tbody.innerHTML = '';

      for (let d = 1; d <= daysInMonth; d++) {
        const dayKey = String(d).padStart(2, '0');
        const rec = wDays[dayKey] || { status: '', ot: '', adv: '', sig: '' };

        const stClass = rec.status === 'P' ? 'st-P' :
                        rec.status === 'H' ? 'st-H' :
                        rec.status === 'A' ? 'st-A' : '';

        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${dayKey}</td>
          <td>
            <select class="att-select ${stClass}" onchange="updateDay('${dayKey}', 'status', this.value, this)">
              <option value="" ${rec.status === '' ? 'selected' : ''}></option>
              <option value="P" style="color:#16a34a;font-weight:800;" ${rec.status === 'P' ? 'selected' : ''}>P</option>
              <option value="H" style="color:#d97706;font-weight:800;" ${rec.status === 'H' ? 'selected' : ''}>½</option>
              <option value="A" style="color:#dc2626;font-weight:800;" ${rec.status === 'A' ? 'selected' : ''}>A</option>
            </select>
          </td>
          <td>
            <input type="number" min="0" step="0.5" value="${rec.ot}" placeholder="-" oninput="updateDay('${dayKey}', 'ot', this.value)" />
          </td>
          <td>
            <input type="number" min="0" value="${rec.adv}" placeholder="-" oninput="updateDay('${dayKey}', 'adv', this.value)" />
          </td>
          <td>
            <input type="text" value="${rec.sig}" placeholder="" oninput="updateDay('${dayKey}', 'sig', this.value)" />
          </td>
        `;
        tbody.appendChild(tr);
      }

      calculateSingleTotals();
    }

    function updateDay(dayKey, field, value, selectEl) {
      const monthVal = appState.currentMonth;
      ensureMonthStore(monthVal);
      const activeWorker = getActiveWorker();
      if (!appState.monthsData[monthVal].workersDays[activeWorker.id][dayKey]) {
        appState.monthsData[monthVal].workersDays[activeWorker.id][dayKey] = { status: '', ot: '', adv: '', sig: '' };
      }
      appState.monthsData[monthVal].workersDays[activeWorker.id][dayKey][field] = value;

      if (field === 'status' && selectEl) {
        selectEl.className = 'att-select ' + (
          value === 'P' ? 'st-P' :
          value === 'H' ? 'st-H' :
          value === 'A' ? 'st-A' : ''
        );
      }
      saveAndCalculate();
    }

    function saveAndCalculate() {
      const monthVal = appState.currentMonth;
      ensureMonthStore(monthVal);
      appState.monthsData[monthVal].dailyRate = document.getElementById('dailyRate').value;
      appState.monthsData[monthVal].otRate = document.getElementById('otRate').value;
      calculateSingleTotals();
      renderMultiCard();
      persistData();
    }

    function computeWorkerStats(worker) {
      const monthVal = appState.currentMonth;
      ensureMonthStore(monthVal);
      const mData = appState.monthsData[monthVal];
      const wDays = (mData.workersDays && mData.workersDays[worker.id]) || {};

      let countP = 0, countH = 0, countA = 0, extraOT = 0, totalAdv = 0;

      Object.values(wDays).forEach(rec => {
        if (rec.status === 'P') countP++;
        else if (rec.status === 'H') countH++;
        else if (rec.status === 'A') countA++;

        extraOT += parseFloat(rec.ot) || 0;
        totalAdv += parseFloat(rec.adv) || 0;
      });

      const globalDailyRate = parseFloat(mData.dailyRate) || 0;
      const workerRate = (worker.customRate !== '' && !isNaN(parseFloat(worker.customRate)))
        ? parseFloat(worker.customRate)
        : globalDailyRate;

      const customOtRate = parseFloat(mData.otRate);
      const effectiveOtRate = (!isNaN(customOtRate) && mData.otRate !== '')
        ? customOtRate
        : (workerRate / 8);

      const halfDayHours = countH * 4;
      const totalAllTimeHours = extraOT + halfDayHours;

      const presentPay = countP * workerRate;
      const halfDayPay = countH * (workerRate * 0.5);
      const extraOtPay = extraOT * effectiveOtRate;

      const grossPay = presentPay + halfDayPay + extraOtPay;
      const netSalary = grossPay - totalAdv;

      return {
        workerRate, countP, countH, countA, totalAllTimeHours,
        presentPay, halfDayPay, extraOtPay, grossPay, totalAdv, netSalary
      };
    }

    function calculateSingleTotals() {
      const activeWorker = getActiveWorker();
      if (!activeWorker) return;
      const s = computeWorkerStats(activeWorker);

      document.getElementById('totalP').innerText = s.countP;
      document.getElementById('payP').innerText = '₹ ' + Math.round(s.presentPay).toLocaleString('en-IN');

      document.getElementById('totalH').innerText = s.countH;
      document.getElementById('payH').innerText = '₹ ' + Math.round(s.halfDayPay).toLocaleString('en-IN');

      document.getElementById('totalOT').innerText = s.totalAllTimeHours + ' Hrs';
      document.getElementById('payOT').innerText = 'OT: ₹ ' + Math.round(s.extraOtPay).toLocaleString('en-IN');

      document.getElementById('grossPay').innerText = '₹ ' + Math.round(s.grossPay).toLocaleString('en-IN');
      document.getElementById('totalAdvance').innerText = '₹ ' + Math.round(s.totalAdv).toLocaleString('en-IN');
      document.getElementById('netSalary').innerText = '₹ ' + Math.round(s.netSalary).toLocaleString('en-IN');
    }

    /* ================= RENDER MULTI ATTENDANCE CARD ================= */
    function renderMultiCard() {
      const monthVal = appState.currentMonth;
      if (!monthVal) return;
      ensureMonthStore(monthVal);

      const [year, month] = monthVal.split('-').map(Number);
      const monthNames = [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ];
      document.getElementById('multiMonthTitle').innerText = `${monthNames[month - 1]} ${year}`;
      document.getElementById('multiWorkersTotalBadge').innerText = appState.workers.length;

      const tbody = document.getElementById('multiAttendanceTableBody');
      if (!tbody) return;
      tbody.innerHTML = '';

      let grandP = 0, grandH = 0, grandA = 0, grandOT = 0, grandGross = 0, grandAdv = 0, grandNet = 0;

      appState.workers.forEach((w, idx) => {
        const s = computeWorkerStats(w);
        grandP += s.countP;
        grandH += s.countH;
        grandA += s.countA;
        grandOT += s.totalAllTimeHours;
        grandGross += s.grossPay;
        grandAdv += s.totalAdv;
        grandNet += s.netSalary;

        const tr = document.createElement('tr');
        if (w.id === appState.activeWorkerId) {
          tr.classList.add('selected-row');
        }
        tr.style.cursor = 'pointer';
        tr.title = 'सिंगल कार्ड में खोलने के लिए क्लिक करें';
        tr.onclick = function () {
          appState.activeWorkerId = w.id;
          switchView('single');
          persistData();
        };

        tr.innerHTML = `
          <td>${w.code || (idx + 1)}</td>
          <td style="text-align:left; padding-left:8px; color:#9f1239;">${w.name || 'Worker'}</td>
          <td>₹${s.workerRate}</td>
          <td class="txt-p">${s.countP}</td>
          <td class="txt-h">${s.countH}</td>
          <td style="color:#dc2626;">${s.countA}</td>
          <td class="txt-ot">${s.totalAllTimeHours}h</td>
          <td class="txt-gross">₹${Math.round(s.grossPay).toLocaleString('en-IN')}</td>
          <td class="txt-adv">₹${Math.round(s.totalAdv).toLocaleString('en-IN')}</td>
          <td class="txt-net">₹${Math.round(s.netSalary).toLocaleString('en-IN')}</td>
        `;
        tbody.appendChild(tr);
      });

      const totalTr = document.createElement('tr');
      totalTr.className = 'grand-total-row';
      totalTr.innerHTML = `
        <td colspan="3" style="text-align:left; padding-left:8px;">GRAND TOTAL (${appState.workers.length} Workers)</td>
        <td>${grandP}</td>
        <td>${grandH}</td>
        <td>${grandA}</td>
        <td>${grandOT}h</td>
        <td>₹${Math.round(grandGross).toLocaleString('en-IN')}</td>
        <td>₹${Math.round(grandAdv).toLocaleString('en-IN')}</td>
        <td>₹${Math.round(grandNet).toLocaleString('en-IN')}</td>
      `;
      tbody.appendChild(totalTr);

      document.getElementById('mAllP').innerText = grandP;
      document.getElementById('mAllH').innerText = grandH;
      document.getElementById('mAllOT').innerText = grandOT + ' Hrs';
      document.getElementById('mAllGross').innerText = '₹ ' + Math.round(grandGross).toLocaleString('en-IN');
      document.getElementById('mAllAdv').innerText = '₹ ' + Math.round(grandAdv).toLocaleString('en-IN');
      document.getElementById('mAllNet').innerText = '₹ ' + Math.round(grandNet).toLocaleString('en-IN');
    }

    function resetSingleWorkerMonth() {
      if (confirm('क्या आप वाकई इस वर्कर के इस महीने का डेटा मिटाना चाहते हैं?')) {
        ensureMonthStore(appState.currentMonth);
        const w = getActiveWorker();
        appState.monthsData[appState.currentMonth].workersDays[w.id] = {};
        renderSingleCard();
        renderMultiCard();
        persistData();
      }
    }

    function resetAllWorkersMonth() {
      if (confirm('क्या आप इस महीने का सभी वर्कर्स का डेटा साफ़ करना चाहते हैं?')) {
        ensureMonthStore(appState.currentMonth);
        appState.monthsData[appState.currentMonth].workersDays = {};
        renderSingleCard();
        renderMultiCard();
        persistData();
      }
    }

    /* ================= SEPARATE PDF PRINT FUNCTIONS ================= */
    function printSingleAttendancePdf() {
      document.body.className = 'print-single-only';
      window.print();
    }

    function printMultiAttendancePdf() {
      document.body.className = 'print-multi-only';
      window.print();
    }

    /* ================= STORAGE & BACKUP ================= */
    function getAllowedThreeMonths() {
      const refMonth = appState.currentMonth || new Date().toISOString().slice(0, 7);
      const [y, m] = refMonth.split('-').map(Number);
      const allowed = new Set();
      for (let offset = 0; offset < 3; offset++) {
        const d = new Date(y, (m - 1) - offset, 1);
        const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        allowed.add(key);
      }
      return allowed;
    }

    function pruneOldMonthsToThree() {
      if (!appState.monthsData) return;
      const allowed = getAllowedThreeMonths();
      Object.keys(appState.monthsData).forEach(mKey => {
        if (!allowed.has(mKey)) {
          delete appState.monthsData[mKey];
        }
      });
    }

    function persistData() {
      pruneOldMonthsToThree();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
      const statusEl = document.getElementById('saveStatus');
      if (statusEl) {
        statusEl.innerText = '⏳ Saving...';
        setTimeout(() => { statusEl.innerText = '✓ Auto-saved (3M + Drive Ready)'; }, 350);
      }
    }

    function exportChromeBackup() {
      const w = getActiveWorker();
      const workerClean = (w.name || 'Worker').replace(/[^a-zA-Z0-9_\u0900-\u097F]/g, '_');
      const fileName = `${workerClean}_Attendance_${appState.currentMonth}.html`;

      const monthVal = appState.currentMonth;
      ensureMonthStore(monthVal);
      const [year, month] = monthVal.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      const wDays = (appState.monthsData[monthVal].workersDays && appState.monthsData[monthVal].workersDays[w.id]) || {};

      let rowsHtml = '';
      for (let d = 1; d <= daysInMonth; d++) {
        const dayKey = String(d).padStart(2, '0');
        const rec = wDays[dayKey] || { status: '', ot: '', adv: '', sig: '' };
        const stDisplay = rec.status === 'H' ? '½' : (rec.status || '-');
        const color = rec.status === 'P' ? '#16a34a' : rec.status === 'H' ? '#d97706' : rec.status === 'A' ? '#dc2626' : '#334155';
        const rowBg = d % 2 === 0 ? '#f8fafc' : '#ffffff';
        rowsHtml += `
          <tr style="background:${rowBg};">
            <td style="font-weight:700;background:#f1f5f9;">${dayKey}</td>
            <td style="font-weight:800;color:${color};">${stDisplay}</td>
            <td>${rec.ot || '-'}</td>
            <td>${rec.adv ? '₹ ' + rec.adv : '-'}</td>
            <td>${rec.sig || ''}</td>
          </tr>
        `;
      }

      const embeddedJson = encodeURIComponent(JSON.stringify(appState));

      const viewableHtml = `<!DOCTYPE html>
<html lang="hi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${w.name} - Attendance Card (${monthVal})</title>
  <style>
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f1f5f9; padding: 12px; color: #1e293b; }
    .card { max-width: 780px; margin: auto; background: #fff; padding: 14px; border: 2px solid #334155; border-radius: 8px; }
    .hdr { text-align: center; background: #fff1f2; border: 1px solid #fecdd3; padding: 8px; border-radius: 6px; margin-bottom: 10px; }
    .hdr h1 { margin: 0; font-size: 22px; color: #9f1239; }
    .hdr p { margin: 3px 0 0; font-size: 12.5px; font-weight: 600; color: #334155; }
    .info { border: 1.5px solid #94a3b8; background: #f8fafc; padding: 8px 10px; border-radius: 6px; margin-bottom: 10px; font-size: 13px; }
    .info-top { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 6px; }
    table { width: 100%; border-collapse: collapse; text-align: center; font-size: 12px; margin-bottom: 10px; border: 1.5px solid #475569; }
    th { background: #1e293b; color: #fff; padding: 6px 4px; border-right: 1px solid #475569; }
    td { padding: 3.5px 4px; border-bottom: 1px solid #cbd5e1; border-right: 1px solid #cbd5e1; }
    .btn { display: block; margin: 14px auto 0; padding: 8px 18px; background: #be123c; color: #fff; border: none; border-radius: 6px; font-weight: 700; cursor: pointer; }
    @media print { .btn { display: none; } body { background: #fff; padding: 0; } }
  </style>
</head>
<body>
  <!--BACKUP_DATA:${embeddedJson}:END_BACKUP_DATA-->
  <div class="card">
    <div class="hdr">
      <h1>${appState.companyName}</h1>
      <p>${appState.companyAddress}</p>
    </div>
    <div class="info">
      <div class="info-top">
        <div><strong>Worker:</strong> <span style="color:#9f1239;font-weight:800;">${w.name}</span></div>
        <div><strong>Card No / ID:</strong> <span style="color:#9f1239;font-weight:800;">${w.code}</span></div>
        <div><strong>Month:</strong> <span style="color:#9f1239;font-weight:800;">${document.getElementById('displayMonthYear').innerText}</span></div>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Present / Absent</th>
          <th>All Time (Hrs)</th>
          <th>उपादेयता (₹)</th>
          <th>Signature</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
    <button class="btn" onclick="window.print()">🖨️ Print / Save PDF</button>
  </div>
</body>
</html>`;

      const blob = new Blob([viewableHtml], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      return fileName;
    }

    function saveToGoogleDriveAuto() {
      pruneOldMonthsToThree();
      const payload = JSON.stringify(appState, null, 2);
      const fileName = `VP_Attendance_3Months_Backup_${appState.currentMonth || 'data'}.json`;
      const blob = new Blob([payload], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      alert(`3 महीने का बैकअप (${fileName}) तैयार हो गया है। Google Drive खुल रहा है—इसे Drive में सेव/अपडेट करें (ब्राउज़र के बिना सीधे Drive API से ऑटो-अपलोड के लिए Google Apps Script / OAuth Client ID चाहिए)।`);
      window.open('https://drive.google.com/drive/my-drive', '_blank');
    }

    function saveToGoogleGmail() {
      const w = getActiveWorker();
      const fileName = exportChromeBackup();
      const subject = encodeURIComponent(`Attendance Card Backup - ${w.name} (${appState.currentMonth})`);
      const body = encodeURIComponent(
        `नमस्ते,\n\nयह ${w.name} (${appState.currentMonth}) की अटेंडेंस और सैलरी शीट है।\n\n` +
        `1. डाउनलोड हुई फ़ाइल (${fileName}) को इस ईमेल में Attach करें और अपनी ही Gmail ID पर भेज दें।\n` +
        `2. आप इस फ़ाइल को सीधे Chrome ब्राउज़र में खोलकर देख भी सकते हैं और ऐप में Restore भी कर सकते हैं।`
      );

      alert(`1. आपकी फ़ाइल (${fileName}) डाउनलोड हो गई है—इसे आप सीधे Chrome में खोलकर देख सकते हैं।\n2. अब Gmail खुल रहा है—उसमें यह फ़ाइल अटैच करके अपनी ही Gmail ID पर भेज दें।`);
      window.open(`https://mail.google.com/mail/?view=cm&fs=1&su=${subject}&body=${body}`, '_blank');
    }

    function importBackup(event) {
      const file = event.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = function (e) {
        try {
          const content = e.target.result;
          let parsedData = null;

          const match = content.match(/<!--BACKUP_DATA:(.*?):END_BACKUP_DATA-->/);
          if (match && match[1]) {
            parsedData = JSON.parse(decodeURIComponent(match[1]));
          } else {
            parsedData = JSON.parse(content);
          }

          if (parsedData && parsedData.monthsData) {
            appState = { ...appState, ...parsedData };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
            alert('डेटा सफलतापूर्वक वापस (Restore) आ गया है!');
            location.reload();
          } else {
            alert('गलत बैकअप फ़ाइल! कृपया सही अटेंडेंस फ़ाइल चुनें।');
          }
        } catch (err) {
          alert('फ़ाइल पढ़ने में त्रुटि हुई। कृपया सही फ़ाइल चुनें।');
        }
      };
      reader.readAsText(file);
    }

    function toggleTopPanel() {
      document.getElementById('topPanel').classList.toggle('hidden');
      document.getElementById('showTopBtnMulti').classList.toggle('hidden');
    }
