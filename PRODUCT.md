# Product

## Register

product

## Users

FinTrack OS is for young adults and adults who want a professional, guided way to understand their personal finances without feeling like they are using a traditional banking portal. They need to register income, expenses, debt payments, savings goals, and monthly progress with enough clarity to make better decisions.

## Product Purpose

The product helps users build a monthly financial picture: what came in, what went out, what remains available, how debt payments are progressing, and how savings recommendations compare with their real behavior. Success means users can return monthly, understand their numbers quickly, and feel guided toward better financial habits.

## Brand Personality

Confident, clear, and alive. The interface should feel professional and trustworthy, but not cold or old-fashioned. Brand moments can use vivid gradients and energetic chart colors, while task surfaces stay clean, readable, and calm.

## Brand Commitments

- The post-login app follows the category standard for modern personal-finance dashboards (sidebar, white cards, one blue primary, editable tables), executed at the craft level of Monarch Money, YNAB and Copilot Money. The user chose it on 2026-10-07 over a banknote-inspired and a ledger-inspired direction.
- The app mirrors the user's monthly spreadsheet workflow: one sheet per month (incomes, expense rows by account and category, minimum cushion), an annual summary, an avalanche debt plan and a configuration sheet. Its shared formulas and the owner-approved financial contract below are the functional specification.

## Financial Contract

Confirmed by the Project Owner on 2026-10-10 after inspecting the original workbook. The shared monthly, summary and avalanche formulas remain the reference; these explicit rules govern the app where the workbook differs.

- **Monthly debt cap:** an empty value (`null` in the API) means no cap. An explicit `0` assigns no extra payment. A cap below the personal minimum preserves that minimum, bounded by the personal payable balance, as the base payment and displays the incompatibility. A recommendation never exceeds that payable balance. Any additional minimum not already included in current payments is reserved before distributing the extra pool; if it consumes the cushion, the plan shows the actual remaining amount and warns about the shortfall.
- **Monetary precision:** money and monetary intermediate results use two decimal places, with halves rounded away from zero, consistently in frontend calculations and API persistence. The original workbook does not explicitly round monetary formulas to cents; this normalization is an approved app rule. Rate precision remains separate: monthly interest/insurance use six decimal places, the benefits rate four and the shared percentage two.
- **Entry and display:** the current UI captures and displays Colombian pesos as whole pesos; calculations and persisted amounts can still contain cents. Whole-peso formatting does not change the stored precision.
- **Income modes and biweekly pay:** confirmed by the Project Owner on 2026-12-01. Each month records how the person is paid. In the detailed mode (base salary, benefits, transport allowance, deductions and disability income) the workbook formulas apply unchanged. In the simple net mode the person enters only what reaches the account: net income is that amount (one monthly pay, or the pay of the 15th plus the end-of-month pay) plus the previous leftover when it goes to available, with no benefits or disability income. With biweekly pay, expenses due on days 1 to 15 come out of the first pay and those due on day 16 to month end out of the second; pockets are split in halves with the odd cent in the second; expenses without a due day and the leftover sent to available count in the first; the second half ends exactly at the month's available amount. In detailed biweekly mode the person types amounts per pay and the app stores them as monthly totals (twice the value), so the year summary and the debt plan are unchanged. The mode applies to the current month and new months; existing months stay detailed and keep their numbers, new accounts start in the simple mode.
- **Debt minimums:** the user enters the current statement's minimum payment and updates it when it changes. The app does not derive a fixed-principal installment or a payment from an amortization term. The personal minimum defaults to the total minimum minus the partner's monthly contribution, with an explicit manual override for other agreements, including the workbook's half-minimum row.

The financial reference and portable synthetic fixtures are documented in `docs/qa-excel-paridad.md`. No private values from the original workbook belong in fixtures or product documentation. Any future change to these rules requires an explicit product decision and regression coverage through the financial domain's public interfaces.
- **Debt interest rate entry:** confirmed by the Project Owner on 2026-12-01. A new debt's rate can be typed as the statement shows it, monthly (M.V.) or effective annual (E.A.). The app converts an effective annual rate with (1 + E.A.)^(1/12) − 1, rounded half up to six decimals, and stores only the monthly rate, so the debt plan and the API are unchanged; the basis the person chose is not stored. Rates shown back to the person (the E.A. equivalent, the interest for the month and the approximate months to pay off) are previews computed with the same monthly cost the plan uses (monthly rate plus insurance) over the personal balance and minimum.

- **Own expense categories:** confirmed by the Project Owner on 2026-12-06. Ahorro, Bolsillo and Deuda stay fixed because the calculations read them (savings, pocket spending and the debt plan). Fijo, Suscripción and Otro become the person's own categories: each account starts with those three, and the person can rename, recolor, archive and create categories, up to 30. Each own category has a type, chosen as «Gasto» or «Suscripción»; a row keeps the workbook group of its category's type, so every total, the annual Suscripciones column and the debt plan read the same groups as before. Changing a category's type moves its rows with it. Removing a category with no rows deletes it; one with rows is archived, keeps its rows and can be restored; at least one own category stays active. Archived categories cannot be chosen for new rows. Colors come from a palette of five (violet, sky, slate, teal and indigo); green, amber and magenta stay reserved for the fixed categories.
- **Excel export:** confirmed by the Project Owner on 2026-12-01 (ExcelJS approved as a new dependency). From Resumen anual the person downloads an .xlsx for a range of months that have a sheet: a Resumen sheet, one sheet per month and a Deudas sheet. Every total is an Excel formula over the cells it adds up (income, totals by type, available, cushion, savings, by category and by account, the summary columns, my balance, my payment, E.A. rate and months to pay off) and carries the result the app computed, so the file reads correctly even where nothing recalculates; Excel recalculates on open. Formulas follow this contract (ROUND to cents, types instead of names for the groups, leftover to available or savings), and the accumulated savings start from the months before the range. Debts are a snapshot of the export day. The file is built in the browser and is never sent to a server; editing it does not change FinTrack OS, and there is no import.

## Anti-references

Avoid legacy bank dashboards, beige finance templates, crypto-trader aesthetics, gamified money apps, and dark-only "terminal" fintech interfaces. Do not let decorative gradients, oversized metrics, or flashy cards compete with financial clarity.

## Design Principles

- Make the next financial action obvious.
- Treat numbers as content, not decoration.
- Use vivid color to explain progress, status, and emphasis.
- Keep everyday workflows quiet, fast, and repeatable.
- Guide without talking down to the user.

## Accessibility & Inclusion

Target WCAG AA. Maintain readable contrast, visible focus states, keyboard-accessible controls, non-color-only status indicators, reduced-motion support, and clear form labels/errors for finance-critical actions.
