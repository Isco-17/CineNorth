import { expect, test } from '@playwright/test'

test('public visitor can browse the film catalog', async ({ page }) => {
  await page.goto('/films')
  await expect(page.getByRole('heading', { name: /Stories, chases and characters/i })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Northern Flame' })).toBeVisible({ timeout: 10000 })
})

test('contact form blocks invalid submissions', async ({ page }) => {
  await page.goto('/contact')
  await page.getByRole('button', { name: /send message/i }).click()
  await expect(page.getByText(/name must be at least 2 characters/i)).toBeVisible()
})

test('admin can sign in and see the dashboard', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('owner@cinenorth.ug')
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: /sign in/i }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible({ timeout: 10000 })
  await expect(page.getByText('New inquiries')).toBeVisible()
})

test('actor can sign in and see their films', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Email').fill('actor@cinenorth.ug')
  await page.getByLabel('Password').fill('password123')
  await page.getByRole('button', { name: /sign in/i }).click()
  await expect(page.getByRole('heading', { name: 'My Films' })).toBeVisible({ timeout: 10000 })
})

test('landing page shows sign in and join as actor links', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /sign in/i }).first()).toBeVisible()
  await expect(page.getByRole('link', { name: /join the platform/i }).first()).toBeVisible()
})

test('register page creates a new actor account', async ({ page }) => {
  await page.goto('/register')
  await expect(page.getByRole('heading', { name: /join cinenorth/i })).toBeVisible({ timeout: 10000 })
  await page.getByLabel('Full name').fill('Test Actor')
  await page.getByLabel('Email').fill('testactor@cinenorth.ug')
  await page.getByLabel('Password', { exact: true }).fill('password123')
  await page.getByLabel('Confirm password').fill('password123')
  await page.getByRole('button', { name: /create account/i }).click()
  await expect(page.getByRole('heading', { name: 'My Films' })).toBeVisible({ timeout: 10000 })
})
