export interface IBuildingMetadataSchema {
	beltSpeed?: number | null
	firstPieceCostMultiplier?: number | null
	lengthPerCost?: number | null
	maxLength?: number | null
	storageSize?: number | null
	powerConsumption?: number | null
	powerConsumptionExponent?: number | null
	manufacturingSpeed?: number | null
	inventorySize?: number | null
	flowLimit?: number | null
	maxPressure?: number | null
	storageCapacity?: number | null
	isVariablePower?: boolean
	minPowerConsumption?: number | null
	maxPowerConsumption?: number | null
}

export interface IManufacturerMetadataSchema extends IBuildingMetadataSchema {
	powerConsumption: number | null
	powerConsumptionExponent: number | null
	manufacturingSpeed: number | null
}

export interface IManufacturerVariablePowerMetadataSchema extends IManufacturerMetadataSchema {
	isVariablePower: true
	minPowerConsumption: number | null
	maxPowerConsumption: number | null
}

export interface IManufacturerFixedPowerMetadataSchema extends IManufacturerMetadataSchema {
	isVariablePower: true
}

export type IManufacturerAnyPowerMetadataSchema = IManufacturerVariablePowerMetadataSchema | IManufacturerFixedPowerMetadataSchema
