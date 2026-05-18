import { faBuilding } from '@awesome.me/kit-90105b07a9/icons/classic/solid'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'

import { getRecipesForItem } from '@/data/helpers'
import { IBuildingSchema } from '@/scripts/bin/schema/IBuildingSchema'

import ItemImage from './ItemImage'
import Recipe from './Recipe'

type Props = {
	building: IBuildingSchema
}

/**
 * Renders a building card and the recipes that produce it. Layout mirrors Item
 * but omits the item-only chrome (stack size, sink points, radioactivity).
 * The card is hidden by default; toggle "Show Buildings" in the sidebar to
 * reveal them.
 */
export default function Building({ building }: Props) {
	const recipes = getRecipesForItem(building.className)
	if (!recipes.length) return null

	return (
		<div
			id={building.className}
			data-printable-item={building.className}
			data-building="true"
			className="flex gap-4 flex-row px-2 [body.multiple-per-page_&]:break-after-auto [body.multiple-per-page_&]:break-inside-avoid [body.multiple-per-page_&]:[orphans:3] [body.multiple-per-page_&]:[widows:3] break-after-page break-inside-auto w-full"
		>
			<div className="p-1 flex flex-col w-full gap-1">
				<div className="flex flex-row w-full justify-between gap-4">
					<div className="flex-1 flex flex-col gap-1 justify-center">
						<div className="flex flex-row gap-2 items-center flex-nowrap">
							<h1 className="text-3xl font-bold text-pretty">{building.name}</h1>
							<FontAwesomeIcon icon={faBuilding} className="text-2xl text-alt-sky/60" title="Building" />
						</div>
						<div className="text-xs leading-normal text-pretty [body.hide-description_&]:hidden">{building.description}</div>
					</div>
					<ItemImage
						itemClass={building.className}
						className="p-1 rounded-md border w-24 h-24 [body.hide-description_&]:h-16 [body.hide-description_&]:w-16"
						width={96}
						height={96}
					/>
				</div>
				<div className="flex flex-col gap-1">
					{recipes.map(recipe => (
						<Recipe key={recipe.className} recipe={recipe} />
					))}
				</div>
			</div>
		</div>
	)
}
