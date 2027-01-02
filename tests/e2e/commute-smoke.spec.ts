import fs from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';

function attachErrorCollectors(page: Page) {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  return { consoleErrors, pageErrors };
}

async function selectStation(page: Page, inputId: string, stationName: string) {
  const input = page.locator(`#${inputId}`);
  await input.click();
  await input.fill(stationName);
  const option = page.getByRole('option', { name: stationName, exact: true }).first();
  if (await option.isVisible().catch(() => false)) {
    await option.click();
  } else {
    await input.press('Enter');
  }
  await expect(input).toHaveValue(stationName);
}

test.describe('Mumbai Commute Disruption E2E Smoke Suite', () => {
  test('selects stations, swaps origin/destination, and renders route cards without console errors', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.locator('#trip-origin')).toBeVisible();
    await expect(page.locator('#trip-destination')).toBeVisible();

    // Select distinct origin and destination on Central Line.
    await selectStation(page, 'trip-origin', 'Dadar');
    await selectStation(page, 'trip-destination', 'CSMT');
    await expect(page.getByTestId('journey-direction-badge')).toBeVisible();

    // Swap origin and destination and confirm values invert cleanly.
    const swapButton = page.locator('button[aria-label*="Swap" i]').first();
    await expect(swapButton).toBeVisible();
    await swapButton.click();

    await expect(page.locator('#trip-origin')).toHaveValue('CSMT');
    await expect(page.locator('#trip-destination')).toHaveValue('Dadar');

    // Advance to Step 2 (route cards) and verify recommended rides render cleanly.
    const nextButton = page.locator('button[type="submit"][form="trip-planner-form"], button:has-text("Next"), button:has-text("Choose")').first();
    await expect(nextButton).toBeVisible();
    await nextButton.click();

    // Route cards should appear with departure/duration details and no error boundary.
    await expect(page.getByText(/Something went wrong/i)).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Lock|Confirm|Back/i }).first()).toBeVisible();

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('\n')}`).toEqual([]);
    expect(pageErrors, `Unexpected page errors: ${pageErrors.join('\n')}`).toEqual([]);
  });

  test('applies and resets corridor filters on Interactive Map and schedule filters on Live Schedules', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.locator('#trip-origin')).toBeVisible();

    // 1. Interactive Map: apply corridor solo filter, verify dimmed corridors, then reset.
    const mapTab = page.getByRole('tab', { name: /Interactive Map/i });
    await expect(mapTab).toBeVisible();
    await mapTab.click();

    const soloCentral = page.getByRole('button', { name: /Show only Central/i });
    await expect(soloCentral).toBeVisible();
    await soloCentral.click();

    // Other corridors should now be marked data-dimmed="true".
    const dimmedCorridors = page.locator('g[data-corridor][data-dimmed="true"]');
    await expect(dimmedCorridors.first()).toBeVisible();

    // Reset corridor filter via Show all corridors control.
    const showAllBtn = page.getByRole('button', { name: /Show all/i }).first();
    await expect(showAllBtn).toBeVisible();
    await showAllBtn.click();
    await expect(dimmedCorridors).toHaveCount(0);

    // 2. Live Schedules: apply a service filter and verify Clear Filters resets cleanly.
    const schedulesTab = page.getByRole('tab', { name: /Live Schedules/i });
    await expect(schedulesTab).toBeVisible();
    await schedulesTab.click();

    const clearFiltersBtn = page.getByRole('button', { name: /Clear Filters/i });
    await expect(clearFiltersBtn).toBeDisabled();

    const trainsBtn = page.getByRole('button', { name: /Suburban Trains/i });
    await expect(trainsBtn).toBeVisible();
    await trainsBtn.click();
    await expect(trainsBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(clearFiltersBtn).toBeEnabled();

    await clearFiltersBtn.click();
    await expect(clearFiltersBtn).toBeDisabled();
    await expect(page.getByRole('button', { name: /All Services/i })).toHaveAttribute('aria-pressed', 'true');

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('\n')}`).toEqual([]);
    expect(pageErrors, `Unexpected page errors: ${pageErrors.join('\n')}`).toEqual([]);
  });

  test('exports a valid .ics calendar trip file without console errors', async ({ page }) => {
    const { consoleErrors, pageErrors } = attachErrorCollectors(page);

    await page.goto('/');
    await expect(page.locator('#trip-origin')).toBeVisible();

    // Open Disruption Diff & Simulator tab where Share & Calendar Export (.ics) lives.
    const diffTab = page.getByRole('tab', { name: /Disruption Diff/i });
    await expect(diffTab).toBeVisible();
    await diffTab.click();

    const exportIcsBtn = page.getByRole('button', { name: /Export \.ics Reminder/i });
    await expect(exportIcsBtn).toBeVisible();
    await expect(exportIcsBtn).toBeEnabled();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      exportIcsBtn.click(),
    ]);

    expect(download.suggestedFilename()).toMatch(/^AURA_Commute_.*\.ics$/);
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    if (filePath) {
      const content = await fs.readFile(filePath, 'utf8');
      expect(content).toContain('BEGIN:VCALENDAR');
      expect(content).toContain('BEGIN:VEVENT');
      expect(content).toContain('END:VCALENDAR');
    }

    expect(consoleErrors, `Unexpected console errors: ${consoleErrors.join('\n')}`).toEqual([]);
    expect(pageErrors, `Unexpected page errors: ${pageErrors.join('\n')}`).toEqual([]);
  });
});
