import chalk from 'chalk'
import * as fs from 'fs'
import * as path from 'path'

import parseBuildings from './parseDocs/building'
import parseBuildingDescriptors from './parseDocs/buildingDescriptor'
import parseGenerators from './parseDocs/generator'
import parseImageMapping from './parseDocs/imageMapping'
import parseItemDescriptors from './parseDocs/itemDescriptor'
import parseRecipes from './parseDocs/recipe'
import parseResourceDescriptors from './parseDocs/resourceDescriptor'
import parseResourceExtractors from './parseDocs/resourceExtractor'
import parseSchematics from './parseDocs/schematic'
import { IItemSchema } from './schema/IItemSchema'
import { IJsonSchema } from './schema/IJsonSchema'
import { DiffFormatter } from './utils/DiffGenerator/DiffFormatter'
import { DiffGenerator } from './utils/DiffGenerator/DiffGenerator'
import { Objects } from './utils/Objects'
import { Strings } from './utils/Strings'

export interface ParseDocsOptions {
	/** Directory containing en-US.json and where output.json/imageMapping.json/diff.txt are written. Defaults to src/data. */
	outputDir?: string
}

export interface ParseDocsResult {
	json: IJsonSchema
	imageMappings: { [key: string]: { full: string; short: string } }
	itemCount: number
	recipeCount: number
	buildingCount: number
	generatorCount: number
	minerCount: number
	resourceCount: number
	schematicCount: number
}

export function readDocsJson(filePath: string): string {
	const buf = fs.readFileSync(filePath)
	if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
		return buf.subarray(2).toString('utf16le')
	}
	if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
		const swapped = Buffer.from(buf.subarray(2))
		swapped.swap16()
		return swapped.toString('utf16le')
	}
	if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
		return buf.subarray(3).toString('utf8')
	}
	return buf.toString('utf8')
}

export function runParseDocs(opts: ParseDocsOptions = {}): ParseDocsResult {
const outputDir = opts.outputDir ?? path.join(__dirname, '..', '..', 'data')

const rawDocs = JSON.parse(readDocsJson(path.join(outputDir, 'en-US.json')))

// Normalize NativeClass strings. Newer Docs.json builds (1.1+) emit
//   Class'/Script/FactoryGame.FGItemDescriptor'
// while older builds emit
//   /Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescriptor'
// Every switch case below uses the long form, so rewrite the short form
// up front and accept either input format transparently.
const docs = rawDocs.map((d: { NativeClass: string; Classes: unknown[] }) => ({
	...d,
	NativeClass: d.NativeClass.startsWith("Class'/Script/")
		? `/Script/CoreUObject.${d.NativeClass}`
		: d.NativeClass,
}))

const oldData: IJsonSchema = JSON.parse(fs.readFileSync(path.join(outputDir, 'output.json')).toString()) as IJsonSchema

const json: IJsonSchema = {
	recipes: {},
	items: {},
	schematics: {},
	generators: {},
	resources: {},
	miners: {},
	buildings: {},
}

let biomass: IItemSchema[] = []
let extraInfo: any[] = []
const imageMapping: { [key: string]: string } = {}
const unprocessed: string[] = []

for (const definitions of docs) {
	console.log(`📁 ${definitions.NativeClass.replace("/Script/CoreUObject.Class'/Script/FactoryGame.", '')}`)
	switch (definitions.NativeClass) {
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescriptor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGEquipmentDescriptor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGConsumableDescriptor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescriptorNuclearFuel'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescAmmoTypeProjectile'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescAmmoTypeColorCartridge'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescAmmoTypeInstantHit'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGAmmoTypeProjectile'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGAmmoTypeSpreadshot'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGAmmoTypeInstantHit'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGPowerShardDescriptor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescriptorPowerBoosterFuel'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGChainsaw'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGChargedWeapon'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGConsumableEquipment'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGEquipmentStunSpear'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGEquipmentZipline'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGGasMask'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGGolfCartDispenser'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGHoverPack'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGJetPack'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGJumpingStilts'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGObjectScanner'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGParachute'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGPoleDescriptor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGPortableMinerDispenser'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGSuitBase'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGWeapon'":
			for (const item of parseItemDescriptors(definitions.Classes)) {
				console.log(` ⭐ ITEM: ${item.className}`)
				json.items[item.className] = item
			}
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGRecipe'":
			for (const recipe of parseRecipes(definitions.Classes)) {
				console.log(` 🍳 RECIPE: ${recipe.className}`)
				json.recipes[recipe.className] = recipe
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGResourceDescriptor'":
			for (const item of parseItemDescriptors(definitions.Classes)) {
				console.log(` ⭐ ITEM: ${item.className}`)
				json.items[item.className] = item
			}
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			for (const resource of parseResourceDescriptors(definitions.Classes)) {
				console.log(` 🪨 RESOURCE: ${resource.item}`)
				json.resources[resource.item] = resource
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGItemDescriptorBiomass'":
			biomass = parseItemDescriptors(definitions.Classes)
			for (const item of biomass) {
				console.log(` ⭐ ITEM: ${item.className}`)
				json.items[item.className] = item
			}
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePole'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableConveyorBelt'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWire'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePowerPole'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableDroneStation'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableTradingPost'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableSpaceElevator'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableManufacturer'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableStorage'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildable'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWall'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableStair'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableConveyorLift'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipelineSupport'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipeline'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipelineJunction'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipelinePump'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipeReservoir'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWaterPump'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFrackingExtractor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFrackingActivator'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableManufacturerVariablePower'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableTrainPlatformCargo'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRailroadStation'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRailroadTrack'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFoundation'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFactory'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableAttachmentMerger'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableAttachmentSplitter'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableResourceSink'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableResourceSinkShop'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGConveyorPoleStackable'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableDockingStation'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGPipeHyperStart'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipeHyper'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePowerStorage'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableTrainPlatformEmpty'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableCircuitSwitch'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableSplitterSmart'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWalkway'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGVehicleDescriptor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableLightSource'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFloodlight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableLightsControlPanel'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableDoor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableCornerWall'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableMAM'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePillar'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRamp'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableJumppad'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRailroadSignal'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableBeam'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFactoryBuilding'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWidgetSign'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableLadder'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePassthrough'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableSnowDispenser'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableBeamLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableCornerWallLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFoundationLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePillarLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePoleLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRampLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWalkwayLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableWallLightweight'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePoleBase'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePassthroughPipeHyper'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableBlueprintDesigner'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableFactorySimpleProducer'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePortal'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePortalSatellite'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePowerBooster'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePriorityPowerSwitch'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGCentralStorageContainer'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePoleConveyor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePolePipe'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePoleStackable'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRailroadAttachment'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildablePipeHyperJunction'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableMergerPriority'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableSnowCannon'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableStackableShelf'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableElevator'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableElevatorFloorStop'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableBarrierCorner'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableConveyorMonitor'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGVehiclePathSegment'":
			for (const building of parseBuildings(definitions.Classes, true)) {
				console.log(` 🏛️ BUILDING: ${building.className}`)
				json.buildings[building.className] = building
			}
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableRadarTower'":
			for (const building of parseBuildings(definitions.Classes, true)) {
				console.log(` 🏛️ BUILDING: ${building.className}`)
				json.buildings[building.className] = building
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableResourceExtractor'":
			for (const building of parseBuildings(definitions.Classes, true)) {
				console.log(` 🏛️ BUILDING: ${building.className}`)
				json.buildings[building.className] = building
			}
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			for (const miner of parseResourceExtractors(definitions.Classes)) {
				json.miners[miner.className] = miner
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableGeneratorFuel'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableGeneratorNuclear'":
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildableGeneratorGeoThermal'":
			for (const building of parseBuildings(definitions.Classes, true)) {
				console.log(` 🏛️ BUILDING: ${building.className}`)
				json.buildings[building.className] = building
			}
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			for (const generator of parseGenerators(definitions.Classes)) {
				console.log(` ⛽ GENERATOR: ${generator.className}`)
				json.generators[generator.className] = generator
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGBuildingDescriptor'":
			extraInfo = parseBuildingDescriptors(definitions.Classes)
			for (const item of parseImageMapping(definitions.Classes)) {
				imageMapping[item.className] = item.image
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGSchematic'":
			for (const schematic of parseSchematics(definitions.Classes)) {
				json.schematics[schematic.className] = schematic
			}
			for (const schematic of parseImageMapping(definitions.Classes)) {
				imageMapping[schematic.className] = schematic.image
			}
			break
		case "/Script/CoreUObject.Class'/Script/FactoryGame.FGCustomizationRecipe'":
			// Paint/pattern/material swatches. Intentionally not part of the notebook.
			break
		default:
			unprocessed.push(definitions.NativeClass)
			console.log(chalk.bold.redBright(`⚠️ NOT PROCESSED: ${definitions.NativeClass}`))
			break
	}
}

if (unprocessed.length > 0) {
	console.log(chalk.bold.redBright(`\n⚠️ ${unprocessed.length} NativeClass group(s) were not processed. Add them to the switch in parseDocs.ts:`))
	for (const c of unprocessed) {
		console.log(chalk.redBright(`   - ${c}`))
	}
}

const vehicleMapping: {
	key: string
	name: string
	description: string
}[] = [
	{
		key: 'Desc_Truck_C',
		name: 'Truck',
		description:
			'48 slot inventory. Has a built in Craft Bench. Can be automated to pick up and deliver resources at Truck Stations. Nicknamed the Unit by FICSIT pioneers because of its massive frame.',
	},
	{
		key: 'Desc_FluidTruck_C',
		name: 'Fluid Truck',
		description:
			"3200 m³ fluid capacity. Can be automated to pick up and deliver liquids at Fluid Truck Stations. Nicknamed 'The Soda Can' by FICSIT pioneers because of its bi-cylindrical frame.",
	},
	{
		key: 'Desc_Tractor_C',
		name: 'Tractor',
		description:
			'25 slot inventory. Has a built in Craft Bench. Can be automated to pick up and deliver resources at Truck Stations. Nicknamed the Sugarcube by FICSIT pioneers.',
	},
	{
		key: 'Desc_FreightWagon_C',
		name: 'Freight Car',
		description:
			'The Freight Car is used to transport large quantity of resources from one place to another. Resources are loaded or unloaded at Freight Platforms.\nMust be build on Railway.',
	},
	{
		key: 'Desc_Locomotive_C',
		name: 'Electric Locomotive',
		description:
			"This locomotive is used to move Freight Cars from station to station.\nRequires 25-110MW of Power to drive.\nMust be built on railway.\nNamed 'Leif' by FISCIT pioneers because of its reliability.",
	},
	{
		key: 'Desc_Explorer_C',
		name: 'Explorer',
		description:
			'24 slot inventory. Has a built in craft bench. Fast and nimble exploration vehicle. Tuned for really rough terrain and can climb almost vertical surfaces.',
	},
	{
		key: 'Desc_CyberWagon_C',
		name: 'Cyber Wagon',
		description: 'Absolutely indestructible.\nNeeds no further introduction.',
	},
	{
		key: 'Desc_DroneTransport_C',
		name: 'Drone',
		description: '',
	},
]

for (const item of vehicleMapping) {
	const building = json.buildings[item.key]
	if (!building) {
		console.log('❌🚚 Missing vehicle', item.key)
		continue
	}
	json.buildings[item.key].name = item.name
	json.buildings[item.key].description = item.description
	json.buildings[item.key].slug = Strings.webalize(item.name)
}

// add extra info to buildings
for (const info of extraInfo) {
	if (info.className in json.buildings) {
		json.buildings[info.className].buildMenuPriority = info.priority
		json.buildings[info.className].categories = info.categories
	}
}

// add biomass stuff to biomass burner
for (const key in json.generators) {
	const index = json.generators[key].fuel.indexOf('FGItemDescriptorBiomass')
	if (index !== -1) {
		json.generators[key].fuel.splice(index, 1)
		json.generators[key].fuel.push(
			...biomass.map(bio => {
				return bio.className
			})
		)
	}
}

// convert liquid requirements to m3
for (const key in json.recipes) {
	const recipe = json.recipes[key]

	// Recipes with no inputs (free buildables like Vehicle Paths, and
	// Recipe_QuantumEnergy_C) have an empty ingredient list, which the docs
	// parser surfaces as a single "Undefined" entry.
	recipe.ingredients = recipe.ingredients.filter(ingredient => ingredient.item !== 'Undefined')

	for (const ingredient of recipe.ingredients) {
		if (!json.items[ingredient.item]) {
			console.log(chalk.greenBright(JSON.stringify({ ingredient, recipe, key }, null, 2)))
			throw new Error('Invalid item ' + ingredient.item + ' (' + key + ')')
		}
		if (json.items[ingredient.item].liquid && ingredient.amount != null) {
			ingredient.amount /= 1000
		}
	}

	for (const product of recipe.products) {
		if (!json.items[product.item]) {
			continue
		}
		if (json.items[product.item].liquid && product.amount != null) {
			product.amount /= 1000
		}
	}
}

// A building is seasonal when its build recipe needs a seasonal (FICSMAS) item,
// so it lands on /seasonal with the items instead of the main buildings page.
for (const key in json.recipes) {
	const recipe = json.recipes[key]
	if (!recipe.forBuilding || !recipe.ingredients.some(ingredient => json.items[ingredient.item]?.seasonal)) {
		continue
	}
	for (const product of recipe.products) {
		if (json.buildings[product.item]) {
			json.buildings[product.item].seasonal = true
		}
	}
}

// attach extractable resources instead of keeping empty array with "everything allowed"
for (const minerKey in json.miners) {
	if (json.miners[minerKey].allowedResources.length > 0) {
		continue
	}

	const allowedResources = [] as string[]
	for (const resourceKey in json.resources) {
		if (!json.items[resourceKey]) {
			throw new Error(`Item of resource type "${resourceKey}" was not found.`)
		}

		const item = json.items[resourceKey]

		if (item.liquid === json.miners[minerKey].allowLiquids) {
			allowedResources.push(resourceKey)
		}
	}

	allowedResources.sort()
	json.miners[minerKey].allowedResources = allowedResources
}

for (const key in json) {
	if (json.hasOwnProperty(key)) {
		json[key as keyof IJsonSchema] = Objects.sortByKeys(json[key as keyof IJsonSchema])
	}
}

const slugs: string[] = []
for (const key in json.items) {
	let slug = json.items[key].slug
	let i = 1
	while (slugs.indexOf(slug) !== -1) {
		slug = json.items[key].slug + '-' + i++
	}
	json.items[key].slug = slug
	slugs.push(slug)
}
for (const key in json.buildings) {
	let slug = json.buildings[key].slug
	let i = 1
	while (slugs.indexOf(slug) !== -1) {
		slug = json.buildings[key].slug + '-' + i++
	}
	json.buildings[key].slug = slug
	slugs.push(slug)
}
for (const key in json.schematics) {
	let slug = json.schematics[key].slug
	let i = 1
	while (slugs.indexOf(slug) !== -1) {
		slug = json.schematics[key].slug + '-' + i++
	}
	json.schematics[key].slug = slug
	slugs.push(slug)
}

function extractPathInfo(fullPath: string) {
	// Extract the short path (everything after the last '/')
	const shortPath = fullPath.split('/').pop()

	return {
		full: fullPath,
		short: shortPath!,
	}
}

const imageMappings = Object.keys(imageMapping).reduce((acc, key) => {
	const pathInfo = extractPathInfo(imageMapping[key])

	acc[key] = pathInfo

	return acc
}, {} as { [key: string]: { full: string; short: string } })

console.group('\n')
console.log('⭐ ITEM COUNT:', Object.keys(json.items).length)
console.log('🍳 RECIPE COUNT:', Object.keys(json.recipes).length)
console.log('🏛️ BUILDING COUNT:', Object.keys(json.buildings).length)
console.log('⛽ GENERATOR COUNT:', Object.keys(json.generators).length)
console.log('⛏️ MINER COUNT:', Object.keys(json.miners).length)
console.log('🪨 RESOURCE COUNT:', Object.keys(json.resources).length)
console.log('📜 SCHEMATIC COUNT:', Object.keys(json.schematics).length)
console.log('\n')
console.log('🐛 SLUGS', slugs.length)
console.log('🗾 IMAGES', Object.keys(imageMappings).length)
console.groupEnd()

fs.writeFileSync(path.join(outputDir, 'output.json'), JSON.stringify(json, null, '\t') + '\n')

const diffGenerator = new DiffGenerator()
fs.writeFileSync(path.join(outputDir, 'diff.txt'), DiffFormatter.diffToMarkdown(diffGenerator.generateDiff(oldData, json)))

fs.writeFileSync(path.join(outputDir, 'imageMapping.json'), JSON.stringify(imageMappings, null, '\t') + '\n')

	return {
		json,
		imageMappings,
		itemCount: Object.keys(json.items).length,
		recipeCount: Object.keys(json.recipes).length,
		buildingCount: Object.keys(json.buildings).length,
		generatorCount: Object.keys(json.generators).length,
		minerCount: Object.keys(json.miners).length,
		resourceCount: Object.keys(json.resources).length,
		schematicCount: Object.keys(json.schematics).length,
	}
}

if (require.main === module) {
	runParseDocs()
}
