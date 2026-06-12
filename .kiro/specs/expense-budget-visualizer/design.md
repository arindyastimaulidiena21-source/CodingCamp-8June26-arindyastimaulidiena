# Design Document

## Overview

The Expense & Budget Visualizer is a fully client-side single-page application (SPA) built with plain HTML, CSS, and Vanilla JavaScript. It runs directly from the filesystem (no server, no build step) and persists all state to the browser's `localStorage`. The application lets users record expense transactions, visualize spending by category with a Chart.js pie chart, review a monthly summary, highlight over-limit transactions, and switch between light and dark themes.

### Key Design Decisions

- **No framework / no build tools**: Keeps the project dependency-free and instantly runnable via `index.html`. Chart.js is loaded via CDN.
- **Single source of truth in `localStorage`**: Every mutation (add, delete, set limit, toggle theme) immediately serializes the complete application state to `localStorage`.
- **Module pattern via an IIFE**: All application code lives in one `js/app.js` file, organized into distinct, cohesive sections (state, storage, render, event handlers) using an IIFE to avoid polluting the global scope.
- **Event-driven re-render**: Every state change triggers a centralized `render()` call, keeping the UI consistent without a virtual DOM.

---

## Architecture

The application follows a simple **event → state mutation → render** cycle:

```
User Action
    │
    ▼
Event Handler (app.js)
    │
    ├── Mutates in-memory state
    ├── Persists state to localStorage
    │
    ▼
render()  ─────────────────────────────────────────────────────────────
    │                                                                   │
    ├── renderTransactionList()     ─── updates #transaction-list       │
    ├── renderBalance()             ─── updates #balance-display        │
    ├── renderChart()               ─── updates Chart.js instance       │
    └── renderMonthlySummary()      ─── updates #monthly-summary        │
                                                                        │
                                    CSS classes on <html> for theme ────┘
```

### File Layout

```
index.html          ← single HTML entry point; loads CDN Chart.js, css/style.css, js/app.js
css/
  style.css         ← all custom styles; light & dark theme variables
js/
  app.js            ← all application logic
```

---

## Components and Interfaces

### HTML Structure (`index.html`)

| Element / ID             | Role                                                          |
|--------------------------|---------------------------------------------------------------|
| `<html id="app-root">`   | Root element; receives `data-theme="dark"` or `"light"`       |
| `#input-form`            | Add-transaction form (name, amount, category, submit button)  |
| `#item-name`             | Text input for item name (maxlength=100)                      |
| `#amount`                | Number input for amount                                       |
| `#category`              | `<select>` with options: Food, Transport, Fun                 |
| `#form-error`            | Inline validation error paragraph (hidden by default)         |
| `#balance-display`       | Shows formatted total balance                                 |
| `#expense-limit-input`   | Number input for user-defined expense limit                   |
| `#limit-error`           | Inline validation error for limit input                       |
| `#transaction-list`      | Scrollable `<ul>` container for all transaction items         |
| `#chart-container`       | Wrapper div holding the pie chart canvas and its placeholder  |
| `#spending-chart`        | `<canvas>` element for Chart.js                               |
| `#chart-placeholder`     | Message shown when no data exists for the chart               |
| `#monthly-summary`       | Container for grouped monthly breakdown rows                  |
| `#theme-toggle`          | Button / checkbox to switch light ↔ dark                      |

### JavaScript Module — `js/app.js`

All code is wrapped in an IIFE: `(function() { ... })();`

#### State Object

```js
const state = {
  transactions: [],   // Transaction[]
  expenseLimit: null, // number | null
  theme: 'light',     // 'light' | 'dark'
};
```

#### Public-Facing Function Signatures (internal to IIFE)

```js
// Storage
function loadState()          // reads & validates localStorage; populates state
function saveTransactions()   // serializes state.transactions to localStorage
function saveExpenseLimit()   // serializes state.expenseLimit to localStorage
function saveTheme()          // serializes state.theme to localStorage

// Validation
function validateTransaction(name, amount, category) // returns { valid, errors }
function validateExpenseLimit(value)                 // returns { valid, parsed }

// State mutations
function addTransaction(name, amount, category)
function deleteTransaction(id)
function setExpenseLimit(value)
function clearExpenseLimit()
function setTheme(theme)

// Rendering
function render()
function renderTransactionList()
function renderBalance()
function renderChart()
function renderMonthlySummary()
function applyTheme()

// Utilities
function formatAmount(n)          // returns string with 2 decimal places
function generateId()             // returns a unique string ID
function groupByMonth(transactions) // returns Map<'YYYY-MM', Transaction[]>
```

#### Chart.js Integration

A single `Chart` instance is created on first load and held in a module-level variable `chartInstance`. On every `renderChart()` call, the existing instance is updated via `.data` and `.update()` rather than destroyed and recreated (avoiding flicker).

---

## Data Models

### Transaction

```js
{
  id:        string,   // unique identifier (Date.now() + random suffix)
  name:      string,   // item name, 1–100 chars
  amount:    number,   // positive float, 0.01–999999999.99
  category:  string,   // 'Food' | 'Transport' | 'Fun'
  createdAt: string,   // ISO 8601 date string (e.g. "2025-06-08T10:23:00.000Z")
}
```

### localStorage Keys

| Key                        | Type     | Value                                    |
|----------------------------|----------|------------------------------------------|
| `ebv_transactions`         | string   | JSON array of Transaction objects        |
| `ebv_expense_limit`        | string   | JSON number, or absent if not set        |
| `ebv_theme`                | string   | `"light"` or `"dark"`                    |

### Validation Rules

| Field          | Rule                                                         |
|----------------|--------------------------------------------------------------|
| `name`         | Non-empty after trim; max 100 characters                     |
| `amount`       | Numeric; range [0.01, 999,999,999.99]; max 2 decimal places  |
| `category`     | Must be one of: `"Food"`, `"Transport"`, `"Fun"`             |
| `expenseLimit` | Numeric; range [0.01, 999,999,999.99]; max 2 decimal places  |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Transaction persistence round-trip

*For any* valid transaction (name, amount, category), after it is added to the application, serializing the transaction list to JSON and parsing it back should produce a list that contains a transaction with identical name, amount, and category values.

**Validates: Requirements 1.2, 1.3, 6.1**

---

### Property 2: Balance equals sum of all transaction amounts

*For any* non-empty list of transactions, the value shown in the Balance_Display should equal the arithmetic sum of all transaction amounts, formatted to exactly 2 decimal places.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 3: Delete removes exactly one transaction

*For any* transaction list with at least one transaction, deleting a transaction by its ID should produce a list of length exactly one less, and no transaction in the new list should carry the deleted ID.

**Validates: Requirements 3.2, 4.3**

---

### Property 4: Whitespace-only and empty names are rejected

*For any* string composed entirely of whitespace (including the empty string), attempting to add it as an item name should be rejected with a validation error, and the transaction list should remain unchanged.

**Validates: Requirements 1.5**

---

### Property 5: Amount out-of-range is rejected

*For any* numeric value outside the range [0.01, 999,999,999.99] (e.g., 0, negative numbers, numbers exceeding the maximum), attempting to add a transaction with that amount should be rejected with a validation error, and the transaction list should remain unchanged.

**Validates: Requirements 1.6**

---

### Property 6: Expense limit highlight invariant

*For any* transaction list and any valid expense limit, every transaction whose amount strictly exceeds the limit should be marked as highlighted, and every transaction whose amount is equal to or below the limit should not be marked as highlighted.

**Validates: Requirements 8.3, 8.4, 8.5**

---

### Property 7: Chart categories match transaction categories

*For any* non-empty transaction list, the set of category labels present in the pie chart should be exactly equal to the set of distinct categories that appear in the transaction list — no more, no fewer.

**Validates: Requirements 5.1, 5.3**

---

### Property 8: Monthly summary totals are consistent with transactions

*For any* transaction list, for every calendar month group in the Monthly_Summary, the displayed total should equal the sum of the amounts of all transactions whose `createdAt` falls within that month and year.

**Validates: Requirements 7.2, 7.3**

---

### Property 9: Theme persistence round-trip

*For any* theme value (`"light"` or `"dark"`), after the theme is set and persisted to localStorage, reloading the application state from localStorage should restore the same theme value.

**Validates: Requirements 9.3, 9.4**

---

### Property 10: Clearing expense limit removes all highlights

*For any* transaction list with an active expense limit, clearing the limit should result in zero transactions being marked as highlighted, regardless of their amounts.

**Validates: Requirements 8.6**

---

## Error Handling

| Scenario                                    | Behavior                                                                                       |
|---------------------------------------------|-----------------------------------------------------------------------------------------------|
| Form submitted with empty field(s)          | Show inline error on `#form-error`; preserve field values; do not add transaction             |
| Form submitted with invalid amount          | Show inline error on `#form-error`; preserve field values; do not add transaction             |
| Expense limit input invalid                 | Show inline error on `#limit-error`; do not update active limit                               |
| `localStorage` read fails / parse error     | Log to console; discard corrupted data; initialize empty state; show one-time toast notice    |
| `localStorage` write fails on add/delete    | Show inline non-blocking error near transaction list; retain in-memory state so UI is correct |
| `localStorage` write fails on theme toggle  | Apply theme visually for session; do not show error (per Req 9.7)                             |
| `localStorage` unavailable on delete        | Retain transaction; show error message (per Req 3.3)                                          |
| Chart.js not loaded (CDN failure)           | Catch instantiation error; hide chart canvas; show static fallback message                    |

---

## Testing Strategy

This feature is a client-side UI application with local storage persistence and Chart.js integration. The core logic (validation, state mutations, aggregation, serialization) consists of pure or near-pure functions that are well-suited to property-based testing. UI rendering and visual behavior are tested with example-based and snapshot-style checks.

### Unit Tests (Example-Based)

Focus on concrete scenarios and edge cases:

- Form validation: empty name, whitespace-only name, amount = 0, amount = 0.001 (too many decimals), amount at boundary values (0.01, 999999999.99)
- `formatAmount(0)` → `"0.00"`, `formatAmount(1.5)` → `"1.50"`
- `groupByMonth([])` → empty map
- Theme initialization: first load defaults to `"light"`
- Empty state rendering: all four components show their empty-state messages
- Corrupted localStorage: app initializes to empty state and shows notice

### Property-Based Tests

Use a library such as [fast-check](https://github.com/dubzzz/fast-check) (loaded via CDN or a single `<script>` include for test HTML). Each property test runs a minimum of **100 iterations**.

Each test is tagged with:
`// Feature: expense-budget-visualizer, Property N: <property_text>`

| Test | Property | Validates |
|------|----------|-----------|
| Transaction round-trip | Property 1 | Req 1.2, 1.3, 6.1 |
| Balance = sum of amounts | Property 2 | Req 4.1–4.3 |
| Delete reduces list by 1 | Property 3 | Req 3.2, 4.3 |
| Whitespace name rejected | Property 4 | Req 1.5 |
| Out-of-range amount rejected | Property 5 | Req 1.6 |
| Highlight invariant | Property 6 | Req 8.3–8.5 |
| Chart categories = distinct tx categories | Property 7 | Req 5.1, 5.3 |
| Monthly totals consistent | Property 8 | Req 7.2, 7.3 |
| Theme persistence round-trip | Property 9 | Req 9.3, 9.4 |
| Clear limit removes highlights | Property 10 | Req 8.6 |

### Integration / Manual Tests

- Open `index.html` in Chrome, Firefox, Edge, Safari: verify all interactions work
- Add 20+ transactions across 3+ months: verify monthly summary ordering and totals
- Close and reopen browser: verify all data and theme are restored from localStorage
- Simulate localStorage quota error: verify error toast appears without crashing
- Disable JavaScript CDN (offline): verify chart fallback message renders
