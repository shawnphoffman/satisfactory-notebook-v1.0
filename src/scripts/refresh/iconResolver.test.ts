import { describe, expect, it } from 'vitest'

import { greenyFilename, greenyUrl } from './greenyMirror'

describe('greenyFilename', () => {
	it('lowercases className and dashes underscores at size 256', () => {
		expect(greenyFilename('Desc_NuclearWaste_C', 256)).toBe('desc-nuclearwaste-c_256.png')
	})

	it('handles 64px variant', () => {
		expect(greenyFilename('Desc_ConstructorMk1_C', 64)).toBe('desc-constructormk1-c_64.png')
	})

	it('preserves BP_ prefix', () => {
		expect(greenyFilename('BP_EquipmentDescriptorZipline_C')).toBe('bp-equipmentdescriptorzipline-c_256.png')
	})
})

describe('greenyUrl', () => {
	it('points at items/ for everything', () => {
		expect(greenyUrl('Desc_Cement_C')).toBe(
			'https://raw.githubusercontent.com/greeny/SatisfactoryTools/master/www/assets/images/items/desc-cement-c_256.png'
		)
	})

	it('accepts an explicit size', () => {
		expect(greenyUrl('Desc_Cement_C', 64)).toMatch(/desc-cement-c_64\.png$/)
	})
})
