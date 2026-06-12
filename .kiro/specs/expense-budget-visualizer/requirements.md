# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that enables users to track personal expenses, categorize spending, and visualize their budget through interactive charts. The application runs entirely in the browser using HTML, CSS, and Vanilla JavaScript, with all data persisted in the browser's Local Storage. No backend server or complex setup is required. The application supports both standalone use and browser extension deployment.

## Glossary

- **App**: The Expense & Budget Visualizer web application
- **Transaction**: A single expense entry containing an item name, amount, category, and the date it was added
- **Transaction_List**: The scrollable UI component displaying all recorded transactions
- **Input_Form**: The UI form component used to add new transactions
- **Category**: A classification label for a transaction; one of: Food, Transport, Fun
- **Balance_Display**: The UI component at the top of the page showing the total sum of all transaction amounts
- **Chart**: The pie chart visualizing spending distribution by category
- **Monthly_Summary**: The UI component displaying an aggregated breakdown of transactions grouped by calendar month and year
- **Expense_Limit**: A user-defined threshold amount above which transactions are highlighted
- **Theme_Toggle**: The UI control that switches the application between Light and Dark visual modes
- **Local_Storage**: The browser's built-in client-side key-value storage API used to persist all application data

---

## Requirements

### Requirement 1: Add a Transaction

**User Story:** As a user, I want to fill in a form with an item name, amount, and category, so that I can record a new expense transaction.

#### Acceptance Criteria

1. THE Input_Form SHALL contain a text field for Item Name (maximum 100 characters), a numeric field for Amount, and a dropdown selector for Category with options: Food, Transport, and Fun.
2. WHEN the user submits the Input_Form with all fields filled and a valid Amount between 0.01 and 999,999,999.99 inclusive, THE App SHALL add the Transaction to the Transaction_List.
3. WHEN the user submits the Input_Form with all fields filled and a valid Amount between 0.01 and 999,999,999.99 inclusive, THE App SHALL persist the Transaction to Local_Storage.
4. WHEN the user submits the Input_Form successfully (all fields filled and Amount valid), THE App SHALL clear all Input_Form fields after successful submission.
5. IF the user submits the Input_Form with one or more empty fields, THEN THE Input_Form SHALL display a validation error message indicating which fields are required, and the current field values SHALL be preserved so the user can correct without re-entering.
6. IF the user submits the Input_Form with an Amount that is not a number between 0.01 and 999,999,999.99 inclusive, THEN THE Input_Form SHALL display a validation error message indicating the Amount must be a positive number up to 999,999,999.99, and the current field values SHALL be preserved.

---

### Requirement 2: View Transaction List

**User Story:** As a user, I want to see a scrollable list of all my recorded transactions, so that I can review my expense history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all persisted Transactions in the order they were added (most recent last), each showing the Item Name, Amount formatted to 2 decimal places, and Category.
2. WHEN the rendered height of the Transaction_List content exceeds the fixed height of the Transaction_List container, THE Transaction_List container SHALL display a vertical scrollbar enabling the user to scroll through all Transactions.
3. WHEN the App loads, THE Transaction_List SHALL render all Transactions previously saved in Local_Storage.
4. WHEN no Transactions exist (either on first load or after all Transactions have been deleted), THE Transaction_List SHALL display a message indicating there are no transactions to show.
5. WHEN a Transaction is added, THE Transaction_List SHALL update to include the new Transaction without requiring a page reload.
6. WHEN a Transaction is deleted, THE Transaction_List SHALL update to remove the deleted Transaction without requiring a page reload.

---

### Requirement 3: Delete a Transaction

**User Story:** As a user, I want to delete a transaction from the list, so that I can correct mistakes or remove unwanted entries.

#### Acceptance Criteria

1. THE Transaction_List SHALL display a delete control for each Transaction.
2. WHEN the user activates the delete control for a Transaction and Local_Storage is available, THE App SHALL remove that Transaction from the Transaction_List and write the updated Transaction list to Local_Storage.
3. IF Local_Storage is unavailable when the user activates the delete control for a Transaction, THEN THE App SHALL retain the Transaction in the Transaction_List and display an error message to the user indicating the deletion could not be completed.
4. THE App SHALL only remove a Transaction as a result of explicit user activation of the delete control; no confirmation dialog is required.

---

### Requirement 4: Display Total Balance

**User Story:** As a user, I want to see my total expenditure at the top of the page, so that I can quickly understand my overall spending.

#### Acceptance Criteria

1. THE Balance_Display SHALL show the sum of all Transaction amounts, formatted with exactly 2 decimal places (e.g., "25.00" not "25").
2. WHEN a Transaction is added, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
3. WHEN a Transaction is deleted, THE Balance_Display SHALL update to reflect the new total without requiring a page reload.
4. WHEN there are no Transactions (on App load or after all Transactions are deleted), THE Balance_Display SHALL show a total of "0.00".

---

### Requirement 5: Visualize Spending by Category

**User Story:** As a user, I want to see a pie chart of my spending by category, so that I can understand how my money is distributed.

#### Acceptance Criteria

1. THE Chart SHALL display a pie chart showing a slice for each Category that has at least one Transaction; each slice SHALL display the Category name and its percentage of total spending.
2. WHEN a Transaction is added, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload.
3. WHEN a Transaction is deleted, THE Chart SHALL update to reflect the new spending distribution without requiring a page reload; IF that deletion removes the last Transaction for a Category, THE Chart SHALL remove that Category's slice.
4. WHEN all Transactions are deleted, THE Chart SHALL immediately display a visible placeholder message indicating there is no spending data to display, ignoring any previously cached chart data.
5. THE App SHALL use Chart.js to render the Chart.
6. WHEN the App loads, THE Chart SHALL render from persisted Transaction data in Local_Storage; IF no Transactions exist in Local_Storage, THE Chart SHALL display the placeholder message described in criterion 4.

---

### Requirement 6: Persist Data Across Sessions

**User Story:** As a user, I want my transactions to be saved between browser sessions, so that I do not lose my data when I close and reopen the browser.

#### Acceptance Criteria

1. WHEN a Transaction is added, THE App SHALL write the updated Transaction list to Local_Storage.
2. WHEN a Transaction is deleted, THE App SHALL write the updated Transaction list to Local_Storage.
3. WHEN the App loads and Local_Storage contains a valid Transaction list, THE App SHALL restore the Transaction_List, Balance_Display, Chart, and Monthly_Summary from that data.
4. IF the data read from Local_Storage cannot be parsed as a valid Transaction list, THEN THE App SHALL discard the corrupted data, initialize all components to an empty state, and display a non-blocking error message to the user indicating that saved data could not be loaded.
5. WHEN the App loads and no Transaction data exists in Local_Storage (e.g., first launch or after data was cleared), THE App SHALL initialize all components to an empty state without displaying an error.

---

### Requirement 7: Monthly Summary View

**User Story:** As a user, I want to view a monthly summary of my expenses, so that I can track my spending patterns over time.

#### Acceptance Criteria

1. WHEN the App loads, THE Monthly_Summary SHALL group all Transactions — each of which carries a date (month and year) assigned at creation time — by calendar month and year, and SHALL display the groups in descending chronological order (most recent month first).
2. THE Monthly_Summary SHALL display the total amount spent for each month, formatted with exactly 2 decimal places.
3. THE Monthly_Summary SHALL display the total amount spent per Category for each month.
4. WHEN a Transaction is added, THE Monthly_Summary SHALL recalculate the total and per-Category amounts for the Transaction's month; IF the Transaction's month is new, THE Monthly_Summary SHALL add a new month row for that month without requiring a page reload.
5. WHEN a Transaction is deleted, THE Monthly_Summary SHALL recalculate the total and per-Category amounts for the Transaction's month; IF the deleted Transaction was the last Transaction for that month, THE Monthly_Summary SHALL remove the month row for that month without requiring a page reload.
6. WHEN no Transactions exist, THE Monthly_Summary SHALL display a message indicating there is no monthly data to show.

---

### Requirement 8: Highlight Expenses Above User-Defined Limit

**User Story:** As a user, I want to define a spending limit and have transactions exceeding it highlighted, so that I can quickly identify overspending.

#### Acceptance Criteria

1. THE App SHALL provide an input field where the user can specify an Expense_Limit as a number between 0.01 and 999,999,999.99 inclusive with up to 2 decimal places; IF the user enters a value outside this range or in an invalid format, THE App SHALL display a validation error and not update the active Expense_Limit.
2. WHEN the user sets a valid Expense_Limit, THE App SHALL persist the Expense_Limit value to Local_Storage.
3. WHILE an Expense_Limit is set, THE Transaction_List SHALL apply a visual distinction (such as a distinct background color or border) to any Transaction whose Amount strictly exceeds the Expense_Limit; Transactions whose Amount is equal to or below the Expense_Limit SHALL have no such distinction.
4. WHEN the Expense_Limit is changed to a new valid value, THE Transaction_List SHALL re-evaluate and update the highlight state of all Transactions within one rendering cycle without requiring a page reload.
5. WHEN a Transaction is added or deleted while an Expense_Limit is active, THE Transaction_List SHALL immediately apply or remove the visual distinction for affected Transactions based on the current Expense_Limit.
6. IF the user clears the Expense_Limit field, THEN THE App SHALL remove all Transaction highlights and remove the Expense_Limit value from Local_Storage.

---

### Requirement 9: Dark/Light Mode Toggle

**User Story:** As a user, I want to toggle between Dark and Light visual themes, so that I can use the application comfortably in different lighting environments.

#### Acceptance Criteria

1. THE App SHALL render in Light mode by default on first load when no theme preference is saved in Local_Storage.
2. WHEN the user activates the Theme_Toggle, THE App SHALL switch the theme applied to the root UI element between Light mode and Dark mode.
3. WHEN the user activates the Theme_Toggle, THE App SHALL persist the selected theme identifier to Local_Storage.
4. WHEN the App loads, IF a theme preference is saved in Local_Storage, THE App SHALL restore that theme; IF no preference is saved, THE App SHALL apply Light mode.
5. WHILE Dark mode is active, THE App SHALL apply a dark theme class to the root UI element; IF the class cannot be applied, THE App SHALL maintain the Dark mode state in Local_Storage and leave the UI in its current appearance.
6. WHILE Light mode is active, THE App SHALL apply a light theme class (or remove the dark theme class) to the root UI element; IF the class cannot be applied, THE App SHALL maintain the Light mode state in Local_Storage and leave the UI in its current appearance.
7. IF Local_Storage is unavailable when the user activates the Theme_Toggle, THE App SHALL apply the new theme for the current session without persisting it, and SHALL NOT display an error.

---

### Requirement 10: File and Code Structure

**User Story:** As a developer, I want the codebase to follow a clear folder structure, so that the project is easy to maintain and extend.

#### Acceptance Criteria

1. THE App SHALL contain exactly one CSS file located inside a `css/` directory; external stylesheets loaded via CDN are exempt from this constraint.
2. THE App SHALL contain exactly one JavaScript file located inside a `js/` directory; external scripts loaded via CDN (such as Chart.js) are exempt from this constraint.
3. THE App SHALL be runnable by opening the `index.html` file directly in a modern browser without a build step or server.
4. THE App SHALL pass all acceptance criteria from Requirements 1–9 when tested in the latest stable release of Chrome, Firefox, Edge, and Safari.
