# Tutorial: track your first month

In this tutorial we will record a salary and an expense, set a budget, and then delete a record and bring it back from a backup. It takes about ten minutes. You do not need to know anything about Penny.

## Before you start

You need Git and Node.js 22.22.1 or newer. Check the version of Node.js:

```bash
node --version
```

We will use invented amounts. If you already keep real records in Penny, follow this tutorial in another browser.

## 1. Start Penny

Download the project and install what it needs:

```bash
git clone https://github.com/thenaijadev/expense_tracker.git
cd expense_tracker
npm ci
```

Start it:

```bash
npm run dev
```

The terminal shows an address, usually `http://localhost:5173/`. Open it in your browser.

You see the **Overview** page. The net balance is **€0.00**, and a message says "A fresh start for your finances".

## 2. Record a salary

1. Click **Add your first entry**.
2. Click **Income**. Notice that the list of categories changes.
3. Type `Monthly salary` as the description and `1500` as the amount.
4. Leave the date as it is, and leave the category on **Salary**.
5. Click **Add transaction**.

The message "Transaction added." appears. **Net balance** and **Total income** now both show **€1,500.00**.

## 3. Record an expense

1. Click **Add transaction**, at the top of the page.
2. Type `Weekly groceries` as the description and `42.50` as the amount.
3. Leave the category on **Food & drink**.
4. Click **Add transaction**.

The net balance falls to **€1,457.50**. A chart called **Where it goes** has appeared, and it shows **Food & drink** at 100%, because it is our only expense so far.

## 4. Set a budget

1. Click **Budgets** in the menu on the left.
2. Click **Edit monthly budget**.
3. Type `600` and click **Save budget**.

The page shows **€557.50** remaining: the budget of €600 minus the €42.50 that we spent. The salary makes no difference, because a budget only counts expenses.

## 5. Make a backup

1. Click **Settings** in the menu.
2. Click **Download backup**.

Your browser downloads a file with a name like `penny-backup-2026-12-03.json`. It contains both transactions and the budget.

## 6. Lose a record and bring it back

First we delete the groceries:

1. Click **Transactions** in the menu.
2. On the **Weekly groceries** line, click the bin.
3. Click **Delete transaction**.

Only the salary is left. Now we bring the groceries back:

1. Click **Settings**, then **Choose a backup**.
2. Select the file that you downloaded. Penny shows that it contains **2 transactions**.
3. Leave **Merge transactions** selected, and click **Restore backup**.

Click **Overview**. The net balance is **€1,457.50** again. The salary is there only once: Penny recognised it and added only the record that was missing.

## What you have done

You have recorded income and an expense, set a budget, and recovered a deleted record from a backup. These are the actions you need each month.

To see a fuller month, click **Settings**, then **Explore sample data**. Your own records stay separate, and **Exit demo** brings you back to them.
