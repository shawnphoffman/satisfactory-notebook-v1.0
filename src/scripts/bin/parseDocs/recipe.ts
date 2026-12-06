import { IAnyRecipeSchema } from '../schema/IRecipeSchema'
import { Arrays } from '../utils/Arrays'
import { Strings } from '../utils/Strings'
import parseBlueprintClass from './blueprintClass'
import parseItemAmount from './itemAmount'

export default function parseRecipes(
	recipes: {
		ClassName: string
		mDisplayName: string
		mIngredients: string
		mProduct: string
		mManufactoringDuration: string
		mManualManufacturingMultiplier: string
		mProducedIn: string
		mVariablePowerConsumptionConstant: string
		mVariablePowerConsumptionFactor: string
	}[]
): IAnyRecipeSchema[] {
	const ignoredRecipes = [
		'Recipe_JumpPadTilted_C',
		'Recipe_JumpPad_C',
		'Recipe_PillarTop_C',
		'Recipe_Stair_1b_C',
		'Recipe_Wall_Conveyor_8x4_04_C',
		'Recipe_Wall_Conveyor_8x4_04_Steel_C',
	]

	const result: IAnyRecipeSchema[] = []

	for (const recipe of recipes) {
		if (ignoredRecipes.indexOf(recipe.ClassName) !== -1) {
			continue
		}

		// Autopilot path markers: free to place, and their buildings are skipped in parseDocs.ts
		if (recipe.ClassName.startsWith('Recipe_VehiclePath_')) {
			continue
		}

		if (!recipe.mProducedIn) {
			continue
		}

		const producedIn = Arrays.ensureArray(Strings.unserializeDocs(recipe.mProducedIn))
			.map(parseBlueprintClass)
			.map((className: string) => {
				return className.replace('Build_', 'Desc_')
			})

		const products = Arrays.ensureArray(Strings.unserializeDocs(recipe.mProduct)).map(parseItemAmount)
		const ingredients = Arrays.ensureArray(Strings.unserializeDocs(recipe.mIngredients)).map(parseItemAmount)

		// ignore converter recipes
		// if (producedIn.indexOf('Desc_Converter_C') !== -1) {
		// 	continue
		// }

		let forBuilding = false
		let inMachine = false
		let inWorkshop = false
		let inHand = false
		const machines = []
		for (const producer of producedIn) {
			if (producer === 'BP_BuildGun_C' || producer === 'FGBuildGun') {
				forBuilding = true
			} else if (producer === 'BP_WorkshopComponent_C') {
				inWorkshop = true
			} else if (
				producer === 'BP_WorkBenchComponent_C' ||
				producer === 'FGBuildableAutomatedWorkBench' ||
				producer === 'Desc_AutomatedWorkBench_C'
			) {
				inHand = true
			} else {
				inMachine = true
				machines.push(producer)
			}
		}

		let alternate = recipe.mDisplayName.indexOf('Alternate: ') !== -1

		if (recipe.ClassName === 'Recipe_Alternate_Turbofuel_C') {
			alternate = true
		}

		const constant = parseFloat(recipe.mVariablePowerConsumptionConstant)
		const factor = parseFloat(recipe.mVariablePowerConsumptionFactor)

		if (constant > 0) {
			result.push({
				slug: Strings.webalize(recipe.mDisplayName),
				name: recipe.mDisplayName,
				className: recipe.ClassName,
				alternate: alternate,
				time: parseFloat(recipe.mManufactoringDuration),
				manualTimeMultiplier: parseFloat(recipe.mManualManufacturingMultiplier),
				ingredients: ingredients,
				forBuilding: forBuilding,
				inMachine: inMachine,
				inHand: inHand,
				inWorkshop: inWorkshop,
				products: products,
				producedIn: machines,
				isVariablePower: true,
				minPower: constant,
				maxPower: constant + factor,
			})
		} else {
			result.push({
				slug: Strings.webalize(recipe.mDisplayName),
				name: recipe.mDisplayName,
				className: recipe.ClassName,
				alternate: alternate,
				time: parseFloat(recipe.mManufactoringDuration),
				manualTimeMultiplier: parseFloat(recipe.mManualManufacturingMultiplier),
				ingredients: ingredients,
				forBuilding: forBuilding,
				inMachine: inMachine,
				inHand: inHand,
				inWorkshop: inWorkshop,
				products: products,
				producedIn: machines,
				isVariablePower: false,
			})
		}
	}
	// console.log('Recipes:', result.length)
	return result
}
