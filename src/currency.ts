import type { CurrencyCode, SupportedCurrency, MoneyResult, ValidationResult } from './types'
import { guardStringInput } from './_guard'

export const SUPPORTED_CURRENCIES: SupportedCurrency[] = [
  'GBP', 'EUR', 'USD', 'JPY', 'CHF', 'CAD', 'AUD', 'NZD',
]

const CURRENCY_LOCALES: Record<SupportedCurrency, string> = {
  GBP: 'en-GB',
  EUR: 'de-DE',
  USD: 'en-US',
  JPY: 'ja-JP',
  CHF: 'de-CH',
  CAD: 'en-CA',
  AUD: 'en-AU',
  NZD: 'en-NZ',
}

const SYMBOL_MAP: Record<string, SupportedCurrency> = {
  '£': 'GBP',
  '€': 'EUR',
  '$': 'USD',
  '¥': 'JPY',
  'CHF': 'CHF',
}

export function validateCurrencyCode(input: string): ValidationResult<CurrencyCode> {
  const guarded = guardStringInput(input)
  if (!guarded.ok) return { valid: false, error: guarded.error }

  const upper = guarded.value.toUpperCase() as SupportedCurrency

  if (!SUPPORTED_CURRENCIES.includes(upper)) {
    return {
      valid: false,
      error: `Unsupported currency code: ${upper}. Supported: ${SUPPORTED_CURRENCIES.join(', ')}`,
    }
  }

  return {
    valid: true,
    value: upper as CurrencyCode,
    formatted: upper,
  }
}

export function formatCurrency(
  amount: number,
  currency: SupportedCurrency,
  locale?: string
): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) {
    return ''
  }
  const resolvedLocale = locale ?? CURRENCY_LOCALES[currency] ?? 'en-GB'
  return new Intl.NumberFormat(resolvedLocale, {
    style: 'currency',
    currency,
    minimumFractionDigits: currency === 'JPY' ? 0 : 2,
    maximumFractionDigits: currency === 'JPY' ? 0 : 2,
  }).format(amount)
}

// Grouping separators that are never used as a decimal separator
const GROUPING_ONLY = /[\s\u00a0\u202f'\u2019]/g

/**
 * Normalises locale-formatted amounts to a plain `1234.56` form.
 * Handles both `1,234.56` (en) and `1.234,56` / `1 234,56` / `1'234.56` styles.
 */
function normaliseAmount(input: string): string {
  const s = input.replace(GROUPING_ONLY, '')
  const lastComma = s.lastIndexOf(',')
  const lastDot = s.lastIndexOf('.')

  if (lastComma !== -1 && lastDot !== -1) {
    // The rightmost separator is the decimal separator
    return lastComma > lastDot
      ? s.replace(/\./g, '').replace(',', '.')
      : s.replace(/,/g, '')
  }

  if (lastComma !== -1) {
    const commaCount = s.split(',').length - 1
    const digitsAfter = s.length - lastComma - 1
    // `1,234` or `1,234,567`: comma is a thousands separator (existing behaviour)
    if (commaCount > 1 || digitsAfter === 3) {
      return s.replace(/,/g, '')
    }
    // `12,50`: comma is the decimal separator
    return s.replace(',', '.')
  }

  if (lastDot !== -1 && s.split('.').length - 1 > 1) {
    // `1.234.567`: dots are thousands separators
    return s.replace(/\./g, '')
  }

  return s
}

export function parseMoney(input: string): MoneyResult {
  const guarded = guardStringInput(input)
  if (!guarded.ok) return { valid: false, error: guarded.error }

  let currency: SupportedCurrency | undefined
  let cleaned = guarded.value.trim()

  for (const [symbol, code] of Object.entries(SYMBOL_MAP)) {
    if (cleaned.startsWith(symbol) || cleaned.endsWith(symbol)) {
      currency = code
      cleaned = cleaned.replace(symbol, '').trim()
      break
    }
  }

  if (!currency) {
    return { valid: false, error: 'Could not detect currency from input. Expected a symbol like £, €, $, ¥' }
  }

  const amount = Number.parseFloat(normaliseAmount(cleaned))

  if (Number.isNaN(amount)) {
    return { valid: false, error: `Could not parse amount from: "${cleaned}"` }
  }

  return {
    valid: true,
    amount,
    currency,
    formatted: formatCurrency(amount, currency),
  }
}
