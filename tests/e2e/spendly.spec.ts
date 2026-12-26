import { expect, test } from '@playwright/test';

test.describe('Spendly end-to-end user journey (Demo Mode)', () => {
  test('explores demo dashboard, adds transaction, checks budgets, goals, reports, and mobile layout', async ({
    page,
  }) => {
    // 1. Open landing page & click Explore Demo
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByText('Spendly').first()).toBeVisible();
    await page.getByRole('button', { name: /Explore Demo/i }).first().click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId('total-balance-value')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cash Flow' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Spending Breakdown' })).toBeVisible();
    await page.waitForTimeout(700);
    await page.screenshot({ path: 'docs/screenshots/dashboard-dark.png', fullPage: true });

    // Toggle to light mode screenshot
    await page.getByRole('button', { name: 'Toggle theme' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: 'docs/screenshots/dashboard-light.png', fullPage: true });
    // Toggle back to dark mode
    await page.getByRole('button', { name: 'Toggle theme' }).click();

    // 2. Add a new Income transaction from dashboard quick action
    await page.getByRole('button', { name: 'Add Income' }).click();
    await page.getByLabel('Description').fill('Playwright Freelance Bonus');
    await page.getByLabel(/Amount/i).fill('12500.50');
    await page.getByRole('dialog').getByRole('button', { name: 'Add Income' }).click();

    await expect(page.getByText('Playwright Freelance Bonus').first()).toBeVisible();

    // 3. Navigate to Transactions & search for the newly added item
    await page.getByRole('link', { name: 'Transactions' }).first().click();
    await expect(page).toHaveURL(/\/transactions/);
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/screenshots/transactions.png', fullPage: true });
    await page.getByPlaceholder(/Search description/i).fill('Playwright Freelance Bonus');
    await expect(page.getByText('Playwright Freelance Bonus')).toBeVisible();

    // 4. Check Budgets page
    await page.getByRole('link', { name: 'Budgets' }).first().click();
    await expect(page).toHaveURL(/\/budgets/);
    await expect(page.getByText('Budget Planner')).toBeVisible();
    await expect(page.getByText('Over Budget').first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/screenshots/budgets.png', fullPage: true });

    // 5. Check Savings Goals & record a contribution
    await page.getByRole('link', { name: 'Savings Goals' }).first().click();
    await expect(page).toHaveURL(/\/goals/);
    await expect(page.getByRole('heading', { name: 'Emergency Fund' })).toBeVisible();
    await page.getByRole('button', { name: 'Add Contribution' }).first().click();
    await page.getByRole('dialog').getByLabel(/Amount/i).fill('5000');
    await page.getByRole('dialog').getByRole('button', { name: 'Record Contribution' }).click();
    await expect(page.getByText('Contribution recorded').first()).toBeVisible();
    await page.waitForTimeout(300);
    await page.screenshot({ path: 'docs/screenshots/goals.png', fullPage: true });

    // 6. Check Analytics page
    await page.getByRole('link', { name: 'Analytics' }).first().click();
    await expect(page).toHaveURL(/\/analytics/);
    await expect(page.getByText('Insights From Your Data')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'docs/screenshots/analytics.png', fullPage: true });

    // 7. Check Reports page
    await page.getByRole('link', { name: 'Reports' }).first().click();
    await expect(page).toHaveURL(/\/reports/);
    await expect(page.getByText('Spendly Statement Report')).toBeVisible();

    // 8. Check Settings & Auth pages
    await page.getByRole('link', { name: 'Settings' }).first().click();
    await expect(page).toHaveURL(/\/settings/);
    await expect(page.getByLabel('Display Currency')).toBeVisible();

    await page.goto('/auth/login');
    await expect(page.getByRole('heading', { name: 'Sign in to Spendly' })).toBeVisible();

    // 9. Verify mobile viewport renders cleanly without horizontal overflow
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/dashboard');
    await expect(page.getByTestId('total-balance-value')).toBeVisible();
    await page.waitForTimeout(500);
    await page.screenshot({ path: 'docs/screenshots/mobile-dashboard.png', fullPage: true });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(overflow).toBe(false);
  });
});
