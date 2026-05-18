import { IColorSchema } from '../schema/IColorSchema'

export interface IItemSchema {
	slug: string
	name: string
	sinkPoints: number
	description: string
	className: string
	stackSize: number
	energyValue: number
	radioactiveDecay: number
	liquid: boolean
	fluidColor: IColorSchema
	/** True for Christmas / Fireworks / event-only items. Hidden by default in the UI. */
	seasonal?: boolean
}
