# my-money

A small personal finance web app for tracking income, expenses, savings and a monthly or weekly budget. The interface is in Arabic and laid out right-to-left by design; the code and this document are in English.

Live app: https://sydmnsyshhd-png.github.io/my-money/

## Features

- Set a base budget for the current period and split it into fixed allocations (charity, a rotating savings group, and savings).
- Before any budget exists, the balance card shows a short Arabic prompt with a button that scrolls straight to the budget form.
- Record extra income and expenses with a title, a category and an amount in Egyptian pounds.
- Edit or delete any entry from the transaction log.
- See the remaining balance and a progress bar with the share of the budget used, plus a warning when spending exceeds what is available.
- Start a new month or week period; the current period is archived automatically and can be reviewed or deleted later.
- Data is saved in the browser with `localStorage`. There is no account, no backend and no network request; everything stays on the device.

## Running locally

There is no build step and no dependencies. Either open `index.html` directly in a browser, or serve the folder:

```bash
python -m http.server 8000
```

Then open http://localhost:8000.

## Live site

The app is published with GitHub Pages from the `main` branch:
https://sydmnsyshhd-png.github.io/my-money/

## File structure

```
my-money/
├── index.html   Page markup (Arabic, dir="rtl")
├── style.css    Styles, typography and layout
└── script.js    App state, rendering and localStorage persistence
```

## Notes

- Interface language: Arabic (RTL). Amounts are shown in Egyptian pounds with Latin digits (`0`-`9`), while every label and date name stays Arabic.
- Records are per browser and per device. Clearing the browser's site data removes them.
- The stored data lives under the `localStorage` key `floosy_finance_v3`.
