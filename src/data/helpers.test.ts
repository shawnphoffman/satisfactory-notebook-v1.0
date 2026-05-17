import { describe, expect, it } from 'vitest'

import { calculateProductionRate } from './helpers'

describe('calculateProductionRate', () => {
	it('returns null when amount is NaN', () => {
		expect(calculateProductionRate(NaN, 4, false)).toBeNull()
	})

	it('computes per-minute rate for solids', () => {
		const r = calculateProductionRate(2, 4, false)
		expect(r).not.toBeNull()
		expect(r!.perMin).toBe(30)
		expect(r!.perMinLabel).toBe('/min')
		expect(r!.perCycleLabel).toBe('x')
		expect(r!.perCycle).toBe(2)
	})

	it('labels liquid products as m³', () => {
		const r = calculateProductionRate(4, 6, true)
		expect(r!.perMinLabel).toBe('m³/min')
		expect(r!.perCycleLabel).toBe('m³')
	})

	it('produces a fraction string for non-integer rates', () => {
		const r = calculateProductionRate(3, 8, false)
		expect(r!.perMin).toBeCloseTo(22.5)
		expect(r!.perMinFraction).toMatch(/\//)
	})
})
