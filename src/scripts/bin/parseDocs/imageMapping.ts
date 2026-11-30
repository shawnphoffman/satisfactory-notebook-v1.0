import { Strings } from '../utils/Strings'

export default function parseImageMapping(
	value: {
		ClassName: string
		mPersistentBigIcon?: string
		mSchematicIcon?: string
	}[]
): {
	className: string
	image: string
}[] {
	const result = []
	for (const item of value) {
		// 01_White is the game's blank placeholder texture, not a real icon
		if (item.mPersistentBigIcon && item.mPersistentBigIcon !== 'None' && !item.mPersistentBigIcon.includes('/Shared/01_White.')) {
			result.push({
				className: item.ClassName,
				image: item.mPersistentBigIcon.replace('Texture2D /', '').replace(/\..*/, '.png'),
			})
		}

		if (item.mSchematicIcon) {
			const iconData = Strings.unserializeDocs(item.mSchematicIcon)
			if (iconData.ResourceObject) {
				result.push({
					className: item.ClassName,
					image: iconData.ResourceObject.replace("'", '').replace('"', '').replace('Texture2D/', '').replace(/\..*/, '.png'),
				})
			}
		}
	}
	return result
}
