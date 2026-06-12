(function () {
  'use strict';

  // ==========================================================================
  // State
  // ==========================================================================
  // In-memory application state. All mutations go through dedicated functions.
  const state = {
    transactions: [],   // Transaction[]
    expenseLimit: null, // number | null
    theme: 'light',     // 'light' | 'dark'
  };

  // ==========================================================================
  // Storage
  // ==========================================================================
  // Functions that read from and write to localStorage:
  //   loadState()          — reads ebv_transactions, ebv_expense_limit, ebv_theme
  //   saveTransactions()   — serializes state.transactions
  //   saveExpenseLimit()   — serializes state.expenseLimit
  //   saveTheme()          — serializes state.theme

  // Module-level flag: show the corruption toast at most once per session.
  var _corruptionToastShown = false;

  function _showCorruptionToast() {
    if (_corruptionToastShown) return;
    _corruptionToastShown = true;

    var toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.textContent = 'Saved data could not be loaded and was reset.';
    document.body.appendChild(toast);

    setTimeout(function () {
      if (toast.parentNode) {
        toast.parentNode.removeChild(toast);
      }
    }, 4000);
  }

  function generateId() {
    return String(Date.now()) + '-' + Math.random().toString(36).slice(2, 9);
  }

  function loadState() {
    var hadError = false;

    // --- ebv_transactions ---
    try {
      var rawTx = localStorage.getItem('ebv_transactions');
      if (rawTx !== null) {
        var parsed = JSON.parse(rawTx);
        if (Array.isArray(parsed)) {
          state.transactions = parsed;
        } else {
          console.error('ebv_transactions is not an array; resetting to [].');
          state.transactions = [];
          hadError = true;
        }
      } else {
        // Key absent → first load; empty state, no error.
        state.transactions = [];
      }
    } catch (e) {
      console.error('Failed to parse ebv_transactions:', e);
      state.transactions = [];
      hadError = true;
    }

    // --- ebv_expense_limit ---
    try {
      var rawLimit = localStorage.getItem('ebv_expense_limit');
      if (rawLimit !== null) {
        var parsedLimit = JSON.parse(rawLimit);
        if (typeof parsedLimit === 'number' && isFinite(parsedLimit) && parsedLimit > 0) {
          state.expenseLimit = parsedLimit;
        } else {
          console.error('ebv_expense_limit is invalid; resetting to null.');
          state.expenseLimit = null;
        }
      } else {
        state.expenseLimit = null;
      }
    } catch (e) {
      console.error('Failed to parse ebv_expense_limit:', e);
      state.expenseLimit = null;
    }

    // --- ebv_theme ---
    try {
      var rawTheme = localStorage.getItem('ebv_theme');
      if (rawTheme !== null) {
        var parsedTheme = JSON.parse(rawTheme);
        state.theme = parsedTheme === 'dark' ? 'dark' : 'light';
      } else {
        state.theme = 'light';
      }
    } catch (e) {
      console.error('Failed to parse ebv_theme:', e);
      state.theme = 'light';
    }

    // Show toast once if any key had a parse/validation error.
    if (hadError) {
      _showCorruptionToast();
    }
  }

  function saveTransactions() {
    try {
      localStorage.setItem('ebv_transactions', JSON.stringify(state.transactions));
    } catch (e) {
      console.error('Failed to save transactions to localStorage:', e);
    }
  }

  function saveExpenseLimit() {
    try {
      if (state.expenseLimit !== null) {
        localStorage.setItem('ebv_expense_limit', JSON.stringify(state.expenseLimit));
      } else {
        localStorage.removeItem('ebv_expense_limit');
      }
    } catch (e) {
      console.error('Failed to save expense limit to localStorage:', e);
    }
  }

  function saveTheme() {
    try {
      localStorage.setItem('ebv_theme', JSON.stringify(state.theme));
    } catch (e) {
      console.error('Failed to save theme to localStorage:', e);
    }
  }

  // ==========================================================================
  // Validation
  // ==========================================================================
  // Pure functions that validate user input before any state mutation:
  //   validateTransaction(name, amount, category) → { valid, errors }
  //   validateExpenseLimit(value)                 → { valid, parsed }

  var VALID_CATEGORIES = ['Food', 'Transport', 'Fun'];
  var AMOUNT_MIN = 0.01;
  var AMOUNT_MAX = 999999999.99;

  /**
   * Returns true if the number has more than 2 decimal places.
   * Uses string-based check to avoid floating-point rounding issues.
   * @param {number} n
   * @returns {boolean}
   */
  function _hasMoreThanTwoDecimals(n) {
    var str = String(n);
    var dotIndex = str.indexOf('.');
    if (dotIndex === -1) return false;
    return str.length - dotIndex - 1 > 2;
  }

  /**
   * Validates a transaction before it is added to state.
   * @param {string} name
   * @param {*} amount  — may be a string from a form input or a number
   * @param {string} category
   * @returns {{ valid: boolean, errors: string[] }}
   */
  function validateTransaction(name, amount, category) {
    var errors = [];

    // --- name ---
    if (typeof name !== 'string' || name.trim().length === 0) {
      errors.push('Item name is required.');
    } else if (name.trim().length > 100) {
      errors.push('Item name must not exceed 100 characters.');
    }

    // --- amount ---
    var parsedAmount = Number(amount);
    if (amount === '' || amount === null || amount === undefined || isNaN(parsedAmount)) {
      errors.push('Amount must be a number.');
    } else if (parsedAmount < AMOUNT_MIN || parsedAmount > AMOUNT_MAX) {
      errors.push('Amount must be between 0.01 and 999,999,999.99.');
    } else if (_hasMoreThanTwoDecimals(parsedAmount)) {
      errors.push('Amount must have no more than 2 decimal places.');
    }

    // --- category ---
    if (VALID_CATEGORIES.indexOf(category) === -1) {
      errors.push('Category must be one of: Food, Transport, Fun.');
    }

    return { valid: errors.length === 0, errors: errors };
  }

  /**
   * Validates an expense limit value before updating state.
   * @param {*} value  — may be a string from a form input or a number
   * @returns {{ valid: boolean, parsed: number }}
   */
  function validateExpenseLimit(value) {
    var parsed = Number(value);

    if (value === '' || value === null || value === undefined || isNaN(parsed)) {
      return { valid: false, parsed: NaN };
    }

    if (parsed < AMOUNT_MIN || parsed > AMOUNT_MAX) {
      return { valid: false, parsed: parsed };
    }

    if (_hasMoreThanTwoDecimals(parsed)) {
      return { valid: false, parsed: parsed };
    }

    return { valid: true, parsed: parsed };
  }

  // ==========================================================================
  // State Mutations
  // ==========================================================================
  // Functions that update in-memory state, persist to localStorage, and
  // trigger a re-render:
  //   addTransaction(name, amount, category)
  //   deleteTransaction(id)
  //   setExpenseLimit(value)
  //   clearExpenseLimit()
  //   setTheme(theme)

  function addTransaction(name, amount, category) {
    var result = validateTransaction(name, amount, category);
    if (!result.valid) {
      return { success: false, errors: result.errors };
    }

    var transaction = {
      id: generateId(),
      name: name.trim(),
      amount: Number(amount),
      category: category,
      createdAt: new Date().toISOString()
    };

    state.transactions.push(transaction);
    saveTransactions();

    try {
      if (typeof render === 'function') render();
    } catch (e) {
      console.error('render() failed in addTransaction:', e);
    }

    return { success: true };
  }

  function deleteTransaction(id) {
    var filtered = state.transactions.filter(function (tx) {
      return tx.id !== id;
    });

    try {
      localStorage.setItem('ebv_transactions', JSON.stringify(filtered));
      state.transactions = filtered;
    } catch (e) {
      console.error('Failed to persist transaction deletion to localStorage:', e);
      // Show inline error near #transaction-list per Req 3.3
      var listEl = document.getElementById('transaction-list');
      if (listEl) {
        var errorEl = document.getElementById('list-error');
        if (!errorEl) {
          errorEl = document.createElement('p');
          errorEl.id = 'list-error';
          errorEl.setAttribute('role', 'alert');
          listEl.parentNode.insertBefore(errorEl, listEl.nextSibling);
        }
        errorEl.textContent = 'Deletion could not be saved. Please try again.';
      }
    }

    try {
      if (typeof render === 'function') render();
    } catch (e) {
      console.error('render() failed in deleteTransaction:', e);
    }
  }

  function setExpenseLimit(value) {
    var result = validateExpenseLimit(value);
    if (!result.valid) {
      return { success: false };
    }

    state.expenseLimit = result.parsed;
    saveExpenseLimit();

    try {
      if (typeof render === 'function') render();
    } catch (e) {
      console.error('render() failed in setExpenseLimit:', e);
    }

    return { success: true };
  }

  function clearExpenseLimit() {
    state.expenseLimit = null;

    try {
      localStorage.removeItem('ebv_expense_limit');
    } catch (e) {
      console.error('Failed to remove expense limit from localStorage:', e);
    }

    try {
      if (typeof render === 'function') render();
    } catch (e) {
      console.error('render() failed in clearExpenseLimit:', e);
    }
  }

  function setTheme(theme) {
    state.theme = theme;

    try {
      saveTheme();
    } catch (e) {
      // Per Req 9.7: apply theme visually for session only; do NOT show error
      console.error('Failed to persist theme to localStorage:', e);
    }

    try {
      if (typeof applyTheme === 'function') applyTheme();
    } catch (e) {
      console.error('applyTheme() failed in setTheme:', e);
    }

    try {
      if (typeof render === 'function') render();
    } catch (e) {
      console.error('render() failed in setTheme:', e);
    }
  }

  // Module-level Chart.js instance — created once and updated on subsequent calls.
  var chartInstance = null;

  // ==========================================================================
  // Rendering
  // ==========================================================================
  // Functions that read state and update the DOM:
  //   render()                — calls all sub-renderers in sequence
  //   renderBalance()         — updates #balance-display
  //   renderTransactionList() — updates #transaction-list
  //   renderChart()           — creates / updates Chart.js instance
  //   renderMonthlySummary()  — updates #monthly-summary
  //   applyTheme()            — sets data-theme on <html id="app-root">

  /**
   * Sums all transaction amounts and updates #balance-display.
   * Shows "0.00" when there are no transactions.
   */
  function renderBalance() {
    var total = 0;
    for (var i = 0; i < state.transactions.length; i++) {
      total += state.transactions[i].amount;
    }

    var balanceEl = document.getElementById('balance-display');
    if (balanceEl) {
      balanceEl.textContent = formatAmount(total);
    }
  }

  /**
   * Renders all transactions into #transaction-list.
   *
   * - Displays each transaction as an <li> showing name, formatted amount,
   *   and category, plus a delete button (Req 2.1, 3.1).
   * - Applies the `over-limit` CSS class to any <li> whose amount strictly
   *   exceeds state.expenseLimit when a limit is set (Req 8.3, 8.4, 8.5).
   * - Shows an empty-state message when there are no transactions (Req 2.4).
   * - Re-renders on every render() call, so additions and deletions are
   *   reflected immediately without a page reload (Req 2.5, 2.6, 3.4).
   */
  function renderTransactionList() {
    var listEl = document.getElementById('transaction-list');
    if (!listEl) return;

    // Clear existing content
    listEl.innerHTML = '';

    // Empty state (Req 2.4)
    if (state.transactions.length === 0) {
      var emptyLi = document.createElement('li');
      emptyLi.className = 'empty-message';
      emptyLi.setAttribute('aria-live', 'polite');
      emptyLi.textContent = 'No transactions to show.';
      listEl.appendChild(emptyLi);
      return;
    }

    // Render each transaction in order added — most recent last (Req 2.1)
    for (var i = 0; i < state.transactions.length; i++) {
      var tx = state.transactions[i];

      var li = document.createElement('li');

      // Over-limit highlight: strictly exceeds limit (Req 8.3)
      if (state.expenseLimit !== null && tx.amount > state.expenseLimit) {
        li.className = 'over-limit';
      }

      // Item name (Req 2.1)
      var nameSpan = document.createElement('span');
      nameSpan.className = 'transaction-name';
      nameSpan.textContent = tx.name;

      // Formatted amount to 2 decimal places (Req 2.1)
      var amountSpan = document.createElement('span');
      amountSpan.className = 'transaction-amount';
      amountSpan.textContent = formatAmount(tx.amount);

      // Category (Req 2.1)
      var categorySpan = document.createElement('span');
      categorySpan.className = 'transaction-category';
      categorySpan.textContent = tx.category;

      // Delete button wired to deleteTransaction(id) (Req 3.1, 3.4)
      var deleteBtn = document.createElement('button');
      deleteBtn.className = 'btn-delete';
      deleteBtn.type = 'button';
      deleteBtn.setAttribute('aria-label', 'Delete ' + tx.name);
      deleteBtn.textContent = 'Delete';

      // Use a closure to capture the correct id for each iteration
      (function (id) {
        deleteBtn.addEventListener('click', function () {
          deleteTransaction(id);
        });
      }(tx.id));

      li.appendChild(nameSpan);
      li.appendChild(amountSpan);
      li.appendChild(categorySpan);
      li.appendChild(deleteBtn);

      listEl.appendChild(li);
    }
  }

  /**
   * Creates or updates the Chart.js pie chart in #spending-chart.
   *
   * - Groups state.transactions by category to build labels + data arrays.
   * - When no transactions exist: hides #spending-chart, shows #chart-placeholder (Req 5.4, 5.6).
   * - When transactions exist: shows #spending-chart, hides #chart-placeholder (Req 5.1).
   * - On first call: creates a new Chart instance (Req 5.5).
   * - On subsequent calls: updates .data and calls .update() to avoid flicker (Req 5.2, 5.3).
   * - Wraps Chart instantiation in try/catch to handle CDN failure (design error-handling table).
   */
  function renderChart() {
    var canvasEl = document.getElementById('spending-chart');
    var placeholderEl = document.getElementById('chart-placeholder');

    if (!canvasEl || !placeholderEl) return;

    // Build category totals from state.transactions
    var totals = {};
    for (var i = 0; i < state.transactions.length; i++) {
      var tx = state.transactions[i];
      if (totals[tx.category] === undefined) {
        totals[tx.category] = 0;
      }
      totals[tx.category] += tx.amount;
    }

    var labels = Object.keys(totals);
    var data = labels.map(function (cat) { return totals[cat]; });

    // No data: show placeholder, hide canvas (Req 5.4, 5.6)
    if (labels.length === 0) {
      canvasEl.style.display = 'none';
      placeholderEl.style.display = '';
      return;
    }

    // Data exists: show canvas, hide placeholder (Req 5.1)
    canvasEl.style.display = '';
    placeholderEl.style.display = 'none';

    // Palette — cycles if more than 3 categories are ever added
    var COLORS = [
      '#4f46e5', // indigo  (Food)
      '#10b981', // emerald (Transport)
      '#f59e0b', // amber   (Fun)
      '#ef4444', // red
      '#8b5cf6', // violet
      '#06b6d4', // cyan
    ];
    var backgroundColors = labels.map(function (_, idx) {
      return COLORS[idx % COLORS.length];
    });

    if (chartInstance) {
      // Update existing instance to avoid flicker (Req 5.2, 5.3)
      chartInstance.data.labels = labels;
      chartInstance.data.datasets[0].data = data;
      chartInstance.data.datasets[0].backgroundColor = backgroundColors;
      chartInstance.update();
    } else {
      // First call: instantiate Chart.js; catch CDN-load failure
      try {
        chartInstance = new Chart(canvasEl, {
          type: 'pie',
          data: {
            labels: labels,
            datasets: [{
              data: data,
              backgroundColor: backgroundColors,
            }]
          },
          options: {
            responsive: true,
            plugins: {
              legend: {
                position: 'bottom',
              },
              tooltip: {
                callbacks: {
                  label: function (context) {
                    var total = context.dataset.data.reduce(function (sum, v) {
                      return sum + v;
                    }, 0);
                    var pct = total > 0
                      ? ((context.parsed / total) * 100).toFixed(1)
                      : '0.0';
                    return context.label + ': ' + pct + '%';
                  }
                }
              }
            }
          }
        });
      } catch (e) {
        // CDN failure: hide canvas, show static fallback text (design error-handling table)
        console.error('Chart.js instantiation failed (CDN may be unavailable):', e);
        canvasEl.style.display = 'none';
        placeholderEl.style.display = '';
        placeholderEl.textContent = 'Chart unavailable. Please check your internet connection.';
      }
    }
  }

  /**
   * Renders the monthly summary into #monthly-summary.
   *
   * - Groups state.transactions by calendar month using groupByMonth().
   * - Displays groups in descending chronological order (most recent first, Req 7.1).
   * - For each month: shows a heading, per-category totals, and the month grand total
   *   formatted to 2 decimal places (Req 7.2, 7.3).
   * - Shows an empty-state message when there are no transactions (Req 7.6).
   * - Re-renders on every render() call so additions and deletions are reflected
   *   immediately without a page reload (Req 7.4, 7.5).
   */
  function renderMonthlySummary() {
    var summaryEl = document.getElementById('monthly-summary');
    if (!summaryEl) return;

    // Clear existing content
    summaryEl.innerHTML = '';

    // Empty state (Req 7.6)
    if (state.transactions.length === 0) {
      var emptyP = document.createElement('p');
      emptyP.className = 'empty-message';
      emptyP.textContent = 'No monthly data to show.';
      summaryEl.appendChild(emptyP);
      return;
    }

    var MONTH_NAMES = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    // Group transactions by month — Map is already in descending order (Req 7.1)
    var monthMap = groupByMonth(state.transactions);

    monthMap.forEach(function (txList, monthKey) {
      // Parse 'YYYY-MM' into a human-readable label, e.g. "June 2025"
      var parts = monthKey.split('-');
      var year = parts[0];
      var monthIndex = parseInt(parts[1], 10) - 1; // convert 1-based to 0-based
      var label = MONTH_NAMES[monthIndex] + ' ' + year;

      // Compute per-category totals (Req 7.3)
      var categoryTotals = {};
      var grandTotal = 0;
      for (var i = 0; i < txList.length; i++) {
        var tx = txList[i];
        if (categoryTotals[tx.category] === undefined) {
          categoryTotals[tx.category] = 0;
        }
        categoryTotals[tx.category] += tx.amount;
        grandTotal += tx.amount;
      }

      // Build the month-group div
      var groupDiv = document.createElement('div');
      groupDiv.className = 'month-group';

      // Month/year heading
      var heading = document.createElement('h3');
      heading.className = 'month-heading';
      heading.textContent = label;
      groupDiv.appendChild(heading);

      // Per-category rows (Req 7.3)
      var categories = Object.keys(categoryTotals);
      for (var j = 0; j < categories.length; j++) {
        var cat = categories[j];
        var catRow = document.createElement('div');
        catRow.className = 'month-category-row';

        var catLabel = document.createElement('span');
        catLabel.textContent = cat;

        var catAmount = document.createElement('span');
        catAmount.textContent = formatAmount(categoryTotals[cat]);

        catRow.appendChild(catLabel);
        catRow.appendChild(catAmount);
        groupDiv.appendChild(catRow);
      }

      // Grand total row (Req 7.2)
      var totalRow = document.createElement('div');
      totalRow.className = 'month-total-row';

      var totalLabel = document.createElement('span');
      totalLabel.textContent = 'Total';

      var totalAmount = document.createElement('span');
      totalAmount.textContent = formatAmount(grandTotal);

      totalRow.appendChild(totalLabel);
      totalRow.appendChild(totalAmount);
      groupDiv.appendChild(totalRow);

      summaryEl.appendChild(groupDiv);
    });
  }

  /**
   * Applies the current theme to the root HTML element by setting
   * data-theme="light" or data-theme="dark" on <html id="app-root">.
   *
   * Per Req 9.5 / 9.6: if the DOM operation fails, log the error but do
   * NOT crash or rethrow — the theme state in localStorage is preserved.
   */
  function applyTheme() {
    try {
      document.documentElement.setAttribute('data-theme', state.theme);
    } catch (e) {
      console.error('applyTheme() failed to set data-theme attribute:', e);
    }
  }

  /**
   * Central render function — calls all sub-renderers in sequence.
   * Every state mutation triggers this to keep the UI consistent.
   */
  function render() {
    applyTheme();
    renderBalance();
    renderTransactionList();
    renderChart();
    renderMonthlySummary();
  }

  // ==========================================================================
  // Utilities
  // ==========================================================================
  // Small helper functions:
  //   formatAmount(n)              → string with exactly 2 decimal places
  //   generateId()                 → unique string (Date.now + random suffix)
  //   groupByMonth(transactions)   → Map<'YYYY-MM', Transaction[]>

  /**
   * Returns the number n formatted to exactly 2 decimal places as a string.
   * @param {number} n
   * @returns {string}
   */
  function formatAmount(n) {
    return n.toFixed(2);
  }

  /**
   * Groups an array of transactions by calendar month in descending chronological order.
   * @param {Array<{createdAt: string}>} transactions
   * @returns {Map<string, Array>}  Map keyed by 'YYYY-MM', most recent month first
   */
  function groupByMonth(transactions) {
    // First pass: collect transactions into a plain object keyed by 'YYYY-MM'
    var groups = {};
    for (var i = 0; i < transactions.length; i++) {
      var tx = transactions[i];
      var key = tx.createdAt.slice(0, 7); // 'YYYY-MM'
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(tx);
    }

    // Sort keys in descending order (most recent month first)
    var keys = Object.keys(groups).sort(function (a, b) {
      return b.localeCompare(a);
    });

    // Build and return a Map in descending chronological order
    var map = new Map();
    for (var j = 0; j < keys.length; j++) {
      map.set(keys[j], groups[keys[j]]);
    }
    return map;
  }

  // ==========================================================================
  // Event Handlers
  // ==========================================================================
  // DOM event bindings (wired on DOMContentLoaded):
  //   #input-form       submit  → addTransaction / show #form-error
  //   #expense-limit-input change/submit → setExpenseLimit / clearExpenseLimit
  //   #theme-toggle     change  → setTheme

  document.addEventListener('DOMContentLoaded', function () {
    // Restore state from localStorage, apply theme immediately, then render
    loadState();
    applyTheme();
    render();

    // Sync theme-toggle checkbox to restored theme (Req 9.4)
    var themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
      themeToggle.checked = (state.theme === 'dark');
    }

    // --- #input-form submit (Req 1.2, 1.4, 1.5, 1.6) ---
    var inputForm = document.getElementById('input-form');
    if (inputForm) {
      inputForm.addEventListener('submit', function (event) {
        event.preventDefault();

        var nameEl     = document.getElementById('item-name');
        var amountEl   = document.getElementById('amount');
        var categoryEl = document.getElementById('category');
        var formError  = document.getElementById('form-error');

        var name     = nameEl     ? nameEl.value     : '';
        var amount   = amountEl   ? amountEl.value   : '';
        var category = categoryEl ? categoryEl.value : '';

        var result = addTransaction(name, amount, category);

        if (!result.success) {
          // Show validation errors; preserve field values (Req 1.5, 1.6)
          if (formError) {
            formError.textContent = result.errors.join(' ');
            formError.hidden = false;
          }
        } else {
          // Clear fields and hide error on success (Req 1.4)
          if (nameEl)     nameEl.value     = '';
          if (amountEl)   amountEl.value   = '';
          if (categoryEl) categoryEl.value = '';
          if (formError)  formError.hidden  = true;
        }
      });
    }

    // --- #expense-limit-input change (Req 8.1, 8.2, 8.6) ---
    var limitInput = document.getElementById('expense-limit-input');
    if (limitInput) {
      limitInput.addEventListener('change', function () {
        var limitError = document.getElementById('limit-error');
        var value = limitInput.value.trim();

        if (value === '') {
          // Empty field → clear the limit (Req 8.6)
          clearExpenseLimit();
          if (limitError) limitError.hidden = true;
        } else {
          var result = setExpenseLimit(value);
          if (!result.success) {
            // Show validation error; do not update limit (Req 8.1)
            if (limitError) {
              limitError.textContent = 'Limit must be a number between 0.01 and 999,999,999.99 with up to 2 decimal places.';
              limitError.hidden = false;
            }
          } else {
            if (limitError) limitError.hidden = true;
          }
        }
      });
    }

    // --- #theme-toggle change (Req 9.2, 9.3, 9.7) ---
    if (themeToggle) {
      themeToggle.addEventListener('change', function (event) {
        var theme = event.target.checked ? 'dark' : 'light';
        setTheme(theme);
        // If localStorage is unavailable, setTheme already handles it silently
        // (applies visually for session only, no error shown — Req 9.7)
      });
    }
  });

})();
