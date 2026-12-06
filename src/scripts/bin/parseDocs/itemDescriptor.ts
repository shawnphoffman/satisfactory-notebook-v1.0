import { IItemSchema } from '../schema/IItemSchema'
import { Strings } from '../utils/Strings'
import parseColor from './color'

export default function parseItemDescriptors(
	items: {
		ClassName: string
		mDisplayName: string
		mDescription: string
		mStackSize: string
		mCanBeDiscarded: string
		mRememberPickUp: string
		mEnergyValue: string
		mRadioactiveDecay: string
		mResourceSinkPoints: string
		mForm: string
		mFluidDensity: string
		mFluidViscosity: string
		mFluidFriction: string
		mFluidColor: string
		mPersistentBigIcon: string
	}[]
) {
	const seasonal = new Set([
		'BP_EquipmentDescriptorCandyCane_C',
		'BP_EquipmentDescriptorSnowballMittens_C',
		'Desc_CandyCane_C',
		'Desc_Gift_C',
		'Desc_Snow_C',
		'Desc_SnowballProjectile_C',
		'Desc_XmasBall1_C',
		'Desc_XmasBall2_C',
		'Desc_XmasBall3_C',
		'Desc_XmasBall4_C',
		'Desc_XmasBallCluster_C',
		'Desc_XmasBow_C',
		'Desc_XmasBranch_C',
		'Desc_XmasDataCartridge1_C',
		'Desc_XmasDataCartridge2_C',
		'Desc_XmasDataCartridge3_C',
		'Desc_XmasDataCartridge4_C',
		'Desc_XmasStar_C',
		'Desc_XmasWreath_C',
		'Desc_CandyCaneDecor_C',
		'Desc_Snowman_C',
		'Desc_WreathDecor_C',
		'Desc_XmassTree_C',
		'Desc_Fireworks_Projectile_01_C',
		'Desc_Fireworks_Projectile_02_C',
		'Desc_Fireworks_Projectile_03_C',
	])
	// The game swaps these placeholders for the player's key bindings. Print the default keys instead.
	const keyBindings: { [key: string]: string } = {
		PlayerMovement_Jump: 'Space',
		PlayerMovement_Crouch: 'C',
	}
	const result: IItemSchema[] = []
	for (const item of items) {
		if (item.mPersistentBigIcon !== 'None' && item.mDisplayName) {
			result.push({
				slug: Strings.webalize(item.mDisplayName),
				className: item.ClassName,
				name: item.mDisplayName,
				sinkPoints: parseInt(item.mResourceSinkPoints) || 0,
				description: (item.mDescription || '')
					.replace(/\r\n/gi, '\n')
					.replace(/\{(\w+)\}/g, (match, name) => keyBindings[name] ?? match),
				stackSize: Strings.stackSizeFromEnum(item.mStackSize),
				energyValue: parseFloat(item.mEnergyValue),
				radioactiveDecay: parseFloat(item.mRadioactiveDecay),
				liquid: item.mForm !== 'RF_SOLID',
				fluidColor: parseColor(Strings.unserializeDocs(item.mFluidColor)),
				...(seasonal.has(item.ClassName) ? { seasonal: true } : {}),
			})
		}
	}
	return result
}
