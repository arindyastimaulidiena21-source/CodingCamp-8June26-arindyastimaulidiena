# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a fully client-side SPA using plain HTML, CSS, and Vanilla JavaScript. All logic lives in `js/app.js` (IIFE pattern), styles in `css/style.css`, and the single entry point is `index.html`. Chart.js is loaded via CDN. State is persisted to `localStorage`. Property-based tests use fast-check loaded via CDN in a separate `tests/` HTML test runner.

## Tasks

- [x] 1. Set up project structure and static HTML shell
  - Create `index.html`, `css/style.css`, and `js/app.js` at the repo root following the file layout in the design
  - Add CDN `<script>` tag for Chart.js in `index.html`
  - Scaffold all required HTML elements with their specified IDs: `#input-form`, `#item-name`, `#amount`, `#category`, `#form-error`, `#balance-display`, `#expense-limit-input`, `#limit-error`, `#transaction-list`, `#chart-container`, `#spending-chart`, `#chart-placeholder`, `#monthly-summary`, `#theme-toggle`
  - Wrap `js/app.js` body in an IIFE: `(function() { ... })();`
  - _Requirements: 10.1, 10.2, 10.3_

- [x] 2. Implement state management and localStorage persistence
  - [x] 2.1 Define the in-memory `state` object and all storage functions
    - Define `state` with `transactions`, `expenseLimit`, and `theme` fields as specified in the design
    - Implement `loadState()` — reads all three `localStorage` keys (`ebv_transactions`, `ebv_expense_limit`, `ebv_theme`), validates parsed data, falls back to empty state on parse error, and shows a one-time toast on corruption
    - Implement `saveTransactions()`, `saveExpenseLimit()`, and `saveTheme()` — each serializes the relevant field; wrap writes in try/catch
    - Implement `generateId()` using `Date.now()` plus a random suffix
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 9.3, 9.4_

 



- [x] 3. Implement validation logic
  - [x] 3.1 Implement `validateTransaction(name, amount, category)`
    - Reject names that are empty or whitespace-only, or exceed 100 characters
    - Reject amounts outside [0.01, 999,999,999.99] or with more than 2 decimal places
    - Reject categories not in `["Food", "Transport", "Fun"]`
    - Return `{ valid: boolean, errors: string[] }`
    - _Requirements: 1.1, 1.5, 1.6_

  - [x] 3.2 Implement `validateExpenseLimit(value)`
    - Reject values outside [0.01, 999,999,999.99] or with more than 2 decimal places
    - Return `{ valid: boolean, parsed: number }`
    - _Requirements: 8.1_

  

  -

- [x] 4. Implement state mutation functions
  - [x] 4.1 Implement `addTransaction`, `deleteTransaction`, `setExpenseLimit`, `clearExpenseLimit`, and `setTheme`
    - `addTransaction(name, amount, category)`: calls `validateTransaction`, pushes a new Transaction object (with `id`, `name`, `amount`, `category`, `createdAt`) to `state.transactions`, calls `saveTransactions()`, then `render()`
    - `deleteTransaction(id)`: filters out the transaction by ID, calls `saveTransactions()` (show error near list if write fails but retain in-memory state), then `render()`
    - `setExpenseLimit(value)`: calls `validateExpenseLimit`, updates `state.expenseLimit`, calls `saveExpenseLimit()`, then `render()`
    - `clearExpenseLimit()`: sets `state.expenseLimit` to `null`, removes `ebv_expense_limit` from localStorage, then `render()`
    - `setTheme(theme)`: updates `state.theme`, calls `saveTheme()`, then `applyTheme()` and `render()`
    - _Requirements: 1.2, 1.3, 1.4, 3.2, 3.3, 3.4, 8.2, 8.6, 9.2, 9.3, 9.7_

  -

- [x] 5. Implement utility and formatting functions
  - [x] 5.1 Implement `formatAmount(n)` and `groupByMonth(transactions)`
    - `formatAmount(n)`: returns the number formatted to exactly 2 decimal places as a string
    - `groupByMonth(transactions)`: returns a `Map<'YYYY-MM', Transaction[]>` derived from each transaction's `createdAt` ISO string; map iteration order should be descending chronological
    - _Requirements: 2.1, 4.1, 7.1, 7.2, 7.3_

- [x] 6. Implement rendering functions
  - [x] 6.1 Implement `renderBalance()`
    - Sum all `state.transactions` amounts using `formatAmount`; update `#balance-display` text; show `"0.00"` when list is empty
    - _Requirements: 4.1, 4.2, 4.3, 4.4_

  - 

  - [x] 6.3 Implement `renderTransactionList()`
    - Render each transaction as an `<li>` showing name, `formatAmount(amount)`, and category
    - Attach a delete button per item wired to `deleteTransaction(id)`
    - Apply over-limit highlight CSS class to items whose amount strictly exceeds `state.expenseLimit`
    - Show empty-state message when `state.transactions` is empty
    - _Requirements: 2.1, 2.2, 2.4, 2.5, 2.6, 3.1, 3.4, 8.3, 8.4, 8.5_

  - 

  - 

  - [x] 6.6 Implement `renderChart()`
    - Create a `Chart` instance on first call (held in module-level `chartInstance`); update `.data` and call `.update()` on subsequent calls to avoid flicker
    - Build labels and data from `state.transactions` grouped by category
    - Show `#chart-placeholder` and hide `#spending-chart` when no transactions exist; reverse when data exists
    - Catch Chart.js instantiation errors (CDN failure): hide canvas, show static fallback message
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6_

  - 

  - [x] 6.8 Implement `renderMonthlySummary()`
    - Use `groupByMonth()` to group transactions; render groups in descending chronological order
    - For each month group, display the month/year heading, per-category totals, and the month grand total formatted to 2 decimal places
    - Show empty-state message when no transactions exist
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.6_

  - 
- [x] 7. Checkpoint — verify core rendering
  - Ensure all tests pass, ask the user if questions arise.

- [x] 8. Implement theme support and CSS variables
  - [x] 8.1 Implement `applyTheme()` and CSS custom properties for light/dark themes
    - In `applyTheme()`: set `data-theme="dark"` or `data-theme="light"` on `<html id="app-root">` based on `state.theme`; if the DOM operation fails, catch and log (do not crash)
    - In `css/style.css`: define CSS custom properties under `[data-theme="light"]` and `[data-theme="dark"]` selectors for background, text, card, border, and highlight colors
    - Default to `"light"` on first load when no `ebv_theme` key exists in localStorage
    - _Requirements: 9.1, 9.2, 9.4, 9.5, 9.6_

- [x] 9. Wire event handlers and central `render()` function
  - [x] 9.1 Implement the central `render()` function and all event handler bindings
    - `render()` calls `renderBalance()`, `renderTransactionList()`, `renderChart()`, `renderMonthlySummary()`, and `applyTheme()` in sequence
    - Bind `#input-form` submit event: read fields, call `addTransaction`, display `#form-error` on failure; clear fields and hide error on success
    - Bind `#expense-limit-input` change/submit event: call `setExpenseLimit` or `clearExpenseLimit`; display `#limit-error` on validation failure
    - Bind `#theme-toggle` change/click event: toggle between `"light"` and `"dark"` via `setTheme`; if localStorage is unavailable apply visually for session only (no error shown per Req 9.7)
    - Call `loadState()` then `render()` on DOMContentLoaded
    - _Requirements: 1.2, 1.4, 1.5, 1.6, 2.3, 2.5, 2.6, 3.2, 4.2, 4.3, 5.2, 5.3, 8.1, 8.2, 8.4, 8.5, 8.6, 9.2, 9.7_

- [x] 10. Final checkpoint — full integration verification
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Property-based tests (tasks 2.2, 2.3, 3.3, 3.4, 4.2, 6.2, 6.4, 6.5, 6.7, 6.9) use fast-check loaded via CDN in a separate `tests/property-tests.html` test runner; each test runs a minimum of 100 iterations
- Each property test file must include the tag comment: `// Feature: expense-budget-visualizer, Property N: <property_text>`
- All requirements are covered by implementation tasks; see `_Requirements:` annotations on each task
- Checkpoints at tasks 7 and 10 ensure incremental validation before final wiring
- Chart.js CDN failure is handled in task 6.6 with a static fallback message

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "3.1", "3.2", "5.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "3.3", "3.4", "4.1"] },
    { "id": 3, "tasks": ["4.2", "6.1", "6.3", "6.6", "6.8", "8.1"] },
    { "id": 4, "tasks": ["6.2", "6.4", "6.5", "6.7", "6.9"] },
    { "id": 5, "tasks": ["9.1"] }
  ]
}
```
