import imageMapping from '@/data/imageMapping.json'
import { IItemAmountSchema } from '@/scripts/bin/schema/IItemAmountSchema'
import { IAnyRecipeSchema } from '@/scripts/bin/schema/IRecipeSchema'

type Props = {
	itemClass: IAnyRecipeSchema['className'] | IItemAmountSchema['item'] | string
	width?: number
	height?: number
	className?: string
	alt?: string
}

type ImageMappingType = {
	[key: string]: { full: string; short: string }
}
const typedImageMapping: ImageMappingType = imageMapping

export default function ItemImage({ itemClass, width, height, className, alt = '' }: Props) {
	const image = typedImageMapping[itemClass]

	if (!image) {
		return null
	}

	const base = image.short.replace(/\.png$/i, '')

	return (
		<picture>
			<source type="image/avif" srcSet={`/images/${base}.avif`} />
			<source type="image/webp" srcSet={`/images/${base}.webp`} />
			<img src={`/images/${image.short}`} alt={alt} width={width} height={height} className={className} loading="lazy" decoding="async" />
		</picture>
	)
}
