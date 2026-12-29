import { describe, it, expect } from 'vitest'
import { validateIBAN } from '../iban'

describe('validateIBAN', () => {
  it('passes a valid UK IBAN', () => {
    const result = validateIBAN('GB29NWBK60161331926819')
    expect(result.valid).toBe(true)
    if (result.valid) {
      expect(result.value).toBe('GB29NWBK60161331926819')
      expect(result.formatted).toBe('GB29 NWBK 6016 1331 9268 19')
      expect(result.countryCode).toBe('GB')
    }
  })

  it('passes a valid UK IBAN with spaces', () => {
    const result = validateIBAN('GB29 NWBK 6016 1331 9268 19')
    expect(result.valid).toBe(true)
  })

  it('passes a valid German IBAN', () => {
    const result = validateIBAN('DE89370400440532013000')
    expect(result.valid).toBe(true)
    if (result.valid) expect(result.countryCode).toBe('DE')
  })

  it('passes a valid Dutch IBAN', () => {
    const result = validateIBAN('NL91ABNA0417164300')
    expect(result.valid).toBe(true)
  })

  it('normalises lowercase input', () => {
    const result = validateIBAN('gb29nwbk60161331926819')
    expect(result.valid).toBe(true)
  })

  it('fails an invalid checksum', () => {
    const result = validateIBAN('GB00NWBK60161331926819')
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error).toContain('checksum')
    }
  })

  it('fails an unsupported country code', () => {
    const result = validateIBAN('XX29NWBK60161331926819')
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error).toContain('Unsupported country code')
    }
  })

  it('fails when too short', () => {
    const result = validateIBAN('GB29')
    expect(result.valid).toBe(false)
  })

  it('fails wrong length for country', () => {
    const result = validateIBAN('GB29NWBK601613')
    expect(result.valid).toBe(false)
    if (!result.valid) {
      expect(result.error).toContain('Invalid length')
    }
  })

  it('fails with invalid characters', () => {
    const result = validateIBAN('GB29NWBK6016133192681!')
    expect(result.valid).toBe(false)
  })

  it('fails on empty string', () => {
    const result = validateIBAN('')
    expect(result.valid).toBe(false)
  })

  it('rejects input exceeding max safe length', () => {
    const long = 'GB29' + '0'.repeat(260)
    const result = validateIBAN(long)
    expect(result.valid).toBe(false)
    if (!result.valid) expect(result.error).toContain('exceed')
  })
})

describe('validateIBAN SWIFT registry countries (issue #7)', () => {
  const examples = [
    'UA213223130000026007233566001',
    'VA59001123000012345678',
    'BY86AKBB10100000002966000000',
    'EG800002000156789012345180002',
    'RU0204452560040702810412345678901',
    'SC74MCBL01031234567890123456USD',
    'LC14BOSL123456789012345678901234',
  ]

  for (const iban of examples) {
    it(`accepts ${iban}`, () => {
      expect(validateIBAN(iban).valid).toBe(true)
    })
  }
})
