import Fraction from 'fraction.js'

import data from '@/data/output.json'
import { IBuildingSchema } from '@/scripts/bin/schema/IBuildingSchema'
import { IAnyRecipeSchema } from '@/scripts/bin/schema/IRecipeSchema'

// TODO Make all of these static data

export const getItemByClassName = (className: string) => {
	const item = Object.values(data.items).find(x => x.className === className)
	if (!item) {
		// console.warn(`No item found for ${className}`)
		return null
	}
	return item
}

export const getBuildingByClassName = (className: string) => {
	if (!className) {
		return null
	}
	// console.log('getBuildingByClassName', className)

	const item = Object.values(data.buildings).find(x => x.className === className)
	if (!item) {
		// console.warn(`No building found for ${className}`)
		return null
	}
	return item
}

export const calculateProductionRate = (amount: number, duration: number, liquid: boolean) => {
	if (Number.isNaN(amount)) {
		return null
	}

	// const amt = liquid ? amount / 1000 : amount
	const amt = liquid ? amount : amount
	const decimal = Number((amt * (60 / duration)).toFixed(4))
	const fraction = new Fraction(decimal).toFraction(true)

	return {
		perMin: decimal,
		perMinFraction: fraction,
		perMinLabel: liquid ? 'm³/min' : '/min',
		perCycle: amt,
		perCycleLabel: liquid ? 'm³' : 'x',
	}
}

const sortRecipes = (recipes: IAnyRecipeSchema[]) =>
	recipes.sort((a, b) => {
		const aAlt = a.name.includes('Alternate')
		const bAlt = b.name.includes('Alternate')

		if (aAlt && bAlt) {
			if (a.name > b.name) return 1
			if (b.name > a.name) return -1
			return 0
		}

		if (aAlt && !bAlt) return 1
		if (!aAlt && bAlt) return -1

		if (a.name > b.name) return 1
		if (b.name > a.name) return -1

		return 0
	})

// Build a recipe-by-product index once at module load. Cuts the home page from
// O(items × recipes × log recipes) to O(recipes + items).
const recipesByProduct = (() => {
	const map = new Map<string, IAnyRecipeSchema[]>()
	for (const recipe of Object.values(data.recipes) as IAnyRecipeSchema[]) {
		for (const product of recipe.products) {
			let bucket = map.get(product.item)
			if (!bucket) {
				bucket = []
				map.set(product.item, bucket)
			}
			bucket.push(recipe)
		}
	}
	for (const bucket of map.values()) {
		sortRecipes(bucket)
	}
	return map
})()

export const getRecipesForItem = (item: string) => recipesByProduct.get(item) ?? []

/** Buildings that have at least one recipe producing them. */
export const buildingsWithRecipes = (): IBuildingSchema[] => {
	const produced = new Set<string>()
	for (const recipe of Object.values(data.recipes)) {
		for (const product of recipe.products) {
			if (product.item in data.buildings) produced.add(product.item)
		}
	}
	return (Object.values(data.buildings) as IBuildingSchema[]).filter(b => produced.has(b.className))
}
