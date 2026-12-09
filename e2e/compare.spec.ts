import { expect, test } from '@playwright/test'
import { fixture, watchErrors } from './helpers'

test('compare two years of the Spotify sample', async ({ page }) => {
  const noErrors = watchErrors(page)
  await page.goto('/app/compare')
  await expect(page.getByRole('heading', { name: 'Compare', level: 1 })).toBeVisible()
  await page.getByTestId('compare-sample-spotify').click()
  await expect(page.getByTestId('match-score')).toHaveText(/^\d+%$/)
  await expect(page.getByRole('region', { name: 'Side by side' })).toContainText('Listening time')
  await expect(page.getByRole('region', { name: 'In both' }).locator('li').first()).toBeVisible()
  await page.getByRole('radio', { name: 'Tracks' }).click()
  await expect(page.getByRole('region', { name: 'Only in first' })).toBeVisible()
  await page.getByRole('button', { name: 'Swap first and second' }).click()
  await expect(page.getByTestId('match-score')).toHaveText(/^\d+%$/)
  noErrors()
})

test('compare two Spotify exports', async ({ page }) => {
  await page.goto('/app/compare')
  await page.getByTestId('compare-sample-spotify').click()
  await expect(page.getByTestId('match-score')).toBeVisible()
  // A real export next to the sample: both stay, and the whole exports become the default pair.
  await page.getByTestId('compare-file-input').setInputFiles(fixture('my_spotify_data.zip'))
  await expect(page.getByRole('region', { name: 'Side by side' })).toContainText('Artists')
  await expect(page.getByLabel('Second side')).toContainText('my_spotify_data')
})

test('YouTube compare needs data first', async ({ page }) => {
  await page.goto('/app/compare')
  await page.getByRole('radio', { name: 'YouTube' }).click()
  await expect(page.getByText('Add YouTube exports to compare')).toBeVisible()
  await page.getByTestId('compare-sample-youtube').click()
  await expect(page.getByTestId('match-score')).toBeVisible()
})
