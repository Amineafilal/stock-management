# Stock Management

An inventory dashboard that shows stock levels, alerts and charts on one screen. It is a front-end demo: it runs in the browser on sample data, with no database.

## Features

- **Inventory table:** add, edit, delete, activate or deactivate products, and change quantities in place
- **Search and filter:** by product name, SKU or supplier, and by category
- **Automatic alerts:** low stock, out of stock and overstock, based on each product's minimum and maximum levels
- **Form validation:** required fields, valid stock limits and no duplicate SKUs
- **Automatic SKU:** generated from the category and name when the field is left empty
- **Charts:** sales trend, inventory by category and stock levels by product
- **Export:** inventory, alerts or a full report as JSON
- **Live update simulation:** quantities change every few seconds, and you can switch this off

## Tech stack

Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, Radix UI components and Recharts.

## Run it locally

You need Node.js and npm.

```bash
git clone https://github.com/Amineafilal/stock-management.git
cd stock-management
npm install --force
npm run dev
```

Then open http://localhost:3000.

`--force` is needed because two packages expect different versions of `date-fns`.

## Current limits

- Data is kept in memory, so changes are lost when you reload the page.
- Sales figures, the category chart and the performance metrics are sample values.
- There are no user accounts and no automated tests.

## Possible next steps

- Store products in a database behind an API
- Calculate the category chart and performance metrics from real data
- Add sign-in and user roles

## License

MIT
