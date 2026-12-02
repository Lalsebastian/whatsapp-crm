import { readFileSync } from 'node:fs'
import { test, expect } from '@playwright/test'
import { useFakeSupabase, openAs } from './support/fakeSupabase.js'
import { trackPageErrors } from './support/pageErrors.js'

test.describe('Owner console', () => {
  test('overview shows KPIs computed from CRM records and renders the lazy charts', async ({ page }) => {
    const errors = trackPageErrors(page)
    await useFakeSupabase(page)
    await openAs(page, 'owner', '/owner')

    const main = page.locator('#crm-main')
    await expect(main.getByRole('heading', { level: 1, name: 'Executive overview' })).toBeVisible()
    // One completed booking (Home Cleaning, AED 200) in the default period.
    const revenue = main.locator('.kpi-card').filter({ hasText: 'Sum of 1 completed jobs in this period' })
    await expect(revenue).toContainText('Revenue')
    await expect(revenue).toContainText('AED 200')

    // The lazily loaded Chart.js chunk renders the revenue chart.
    const revenueChart = main.locator('div').filter({ has: page.getByText('Revenue over time', { exact: true }) }).locator('canvas')
    await revenueChart.first().scrollIntoViewIfNeeded()
    await expect(revenueChart.first()).toBeVisible()

    expect(errors()).toEqual([])
  })

  test('bookings: lists records and changes a status with an undo toast', async ({ page }) => {
    const errors = trackPageErrors(page)
    const backend = await useFakeSupabase(page)
    await openAs(page, 'owner', '/owner?view=bookings')

    const table = page.getByRole('table')
    await expect(table.getByText('BK-AC1001')).toBeVisible()
    await expect(table.getByText('BK-PL2002')).toBeVisible()

    await table.getByRole('combobox', { name: 'Change status for BK-AC1001' }).click()
    await page.getByRole('option', { name: 'Completed' }).click()

    await expect(page.getByRole('status').filter({ hasText: 'Booking status updated' })).toBeVisible()
    await expect.poll(() => backend.tables.bookings.find((row) => row.id === 'bk-1').status).toBe('completed')
    expect(backend.writes).toContainEqual(expect.objectContaining({ table: 'bookings', method: 'PATCH', ids: ['bk-1'] }))

    await page.getByRole('button', { name: 'Undo' }).click()
    await expect.poll(() => backend.tables.bookings.find((row) => row.id === 'bk-1').status).toBe('confirmed')
    expect(errors()).toEqual([])
  })

  test('quotation basis: creates a quotation and sends it to the customer', async ({ page }) => {
    const errors = trackPageErrors(page)
    const backend = await useFakeSupabase(page)
    await page.context().route(/wa\.me|api\.whatsapp\.com/, (route) => route.fulfill({ status: 200, contentType: 'text/plain', body: 'ok' }))
    await openAs(page, 'owner', '/owner?view=bookings&record=bk-2')

    await page.getByRole('combobox', { name: 'Order pricing type' }).click()
    await page.getByRole('option', { name: 'Quotation basis' }).click()
    await expect.poll(() => backend.tables.bookings.find((row) => row.id === 'bk-2').pricing_type).toBe('quotation')

    await page.getByRole('button', { name: 'Create quotation' }).click()
    const editor = page.getByRole('dialog', { name: 'New quotation' })
    await editor.getByLabel('Item 1 description').fill('Pipe replacement')
    await editor.getByLabel('Item 1 unit price').fill('450')
    await expect(editor.getByTestId('quotation-total')).toContainText('450')
    await editor.getByRole('button', { name: 'Save quotation' }).click()

    const quotation = page.getByRole('region', { name: 'Quotation' })
    await expect(quotation).toContainText('Draft')
    await expect(quotation).toContainText('Pipe replacement')
    expect(backend.tables.crm_quotations[0]).toEqual(expect.objectContaining({ booking_id: 'bk-2', version: 1, status: 'draft', total: 450 }))

    await quotation.getByRole('button', { name: 'Send to customer' }).click()
    const composer = page.getByRole('region', { name: 'Compose: Quotation shared' })
    const link = composer.getByRole('link', { name: /Open in WhatsApp/ })
    const text = decodeURIComponent(await link.getAttribute('href'))
    expect(text).toContain('Pipe replacement')
    expect(text).toContain('450')
    const popup = page.waitForEvent('popup')
    await link.click()
    await (await popup).close()

    await expect.poll(() => backend.tables.crm_quotations[0].status).toBe('sent')
    await expect.poll(() => backend.tables.crm_message_log.length).toBe(1)
    expect(backend.tables.crm_message_log[0]).toEqual(expect.objectContaining({ template_key: 'customer.quotation_shared', language: 'ml' }))
    expect(errors()).toEqual([])
  })

  test('control centre: edits a message template', async ({ page }) => {
    const errors = trackPageErrors(page)
    const backend = await useFakeSupabase(page)
    await openAs(page, 'owner', '/owner?view=control')

    await page.getByRole('tab', { name: 'Templates' }).click()
    await expect(page.getByText('Order message templates')).toBeVisible()
    await page.getByRole('button', { name: 'Edit Booking confirmed', exact: true }).click()
    const editor = page.getByRole('dialog', { name: /Edit template · Booking confirmed/ })
    await editor.getByLabel('English message').fill('Hi {{customer_name}}, booking {{booking_ref}} is confirmed.\n– Team {{brand}}')
    await expect(editor.locator('pre')).toContainText('booking BK-AC1001 is confirmed')
    await editor.getByRole('button', { name: 'Save changes' }).click()

    await expect.poll(() => backend.tables.crm_message_templates.length).toBe(1)
    expect(backend.tables.crm_message_templates[0]).toEqual(expect.objectContaining({ key: 'customer.booking_confirmed', is_custom: false, body: { en: 'Hi {{customer_name}}, booking {{booking_ref}} is confirmed.\n– Team {{brand}}' } }))
    await expect(page.getByRole('row', { name: /Booking confirmed Confirm a fixed-price/ })).toContainText('Customised')

    // The portable pack for other developers includes the edit.
    const download = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download templates' }).click()
    const file = await download
    expect(file.suggestedFilename()).toMatch(/^joboy-message-templates-\d{4}-\d{2}-\d{2}\.json$/)
    const pack = JSON.parse(readFileSync(await file.path(), 'utf8'))
    expect(pack).toEqual(expect.objectContaining({ format: 'joboy-message-templates', source: 'crm-export' }))
    expect(pack.templates).toHaveLength(50)
    expect(pack.templates.find((template) => template.key === 'customer.booking_confirmed').body.en).toContain('is confirmed.')
    expect(errors()).toEqual([])
  })

  test('bookings: offers a matching update after a status change', async ({ page }) => {
    const errors = trackPageErrors(page)
    await useFakeSupabase(page)
    await openAs(page, 'owner', '/owner?view=bookings')

    await page.getByRole('table').getByRole('combobox', { name: 'Change status for BK-AC1001' }).click()
    await page.getByRole('option', { name: 'Rescheduled' }).click()

    const offer = page.getByRole('status').filter({ hasText: 'Let them know?' })
    await expect(offer).toContainText('Reschedule confirmed')
    await offer.getByRole('button', { name: 'Send update' }).click()
    const composer = page.getByRole('region', { name: 'Compose: Reschedule confirmed' })
    await expect(composer).toBeVisible()
    await expect(composer.getByRole('link', { name: /Open in WhatsApp/ })).toHaveAttribute('href', /^https:\/\/wa\.me\/971501110001\?text=/)
    expect(errors()).toEqual([])
  })

  test('complaints: sends an update from a complaint with its reference filled in', async ({ page }) => {
    const errors = trackPageErrors(page)
    await useFakeSupabase(page)
    await openAs(page, 'owner', '/owner?view=complaints&record=cm-1')

    await page.getByRole('region', { name: 'Complaint actions' }).getByRole('button', { name: 'Send update' }).click()
    const composer = page.getByRole('region', { name: 'Compose: Complaint registered' })
    await expect(composer.getByLabel('Complaint reference')).toHaveValue('CM-LEAK01')
    const href = await composer.getByRole('link', { name: /Open in WhatsApp/ }).getAttribute('href')
    expect(href).toMatch(/^https:\/\/wa\.me\/971501110002\?text=/)
    expect(decodeURIComponent(href)).toContain('CM-LEAK01')
    expect(errors()).toEqual([])
  })

  test('navigates between modules from the sidebar', async ({ page }) => {
    const errors = trackPageErrors(page)
    await useFakeSupabase(page)
    await openAs(page, 'owner', '/owner')

    await page.getByRole('link', { name: /Complaints/ }).click()
    await expect(page).toHaveURL(/view=complaints/)
    await expect(page.getByText('CM-LEAK01').first()).toBeVisible()

    await page.getByRole('link', { name: /Escalations/ }).click()
    await expect(page).toHaveURL(/view=escalations/)
    const escalation = page.getByRole('table').getByRole('row', { name: /Omar Haddad/ })
    await expect(escalation).toContainText('explicit_human_request')
    await expect(escalation).toContainText('Open')
    expect(errors()).toEqual([])
  })
})
