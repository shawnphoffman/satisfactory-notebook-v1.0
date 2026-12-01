import Link from 'next/link'

import Building from '@/components/Building'
import Item from '@/components/Item'
import { buildingsWithRecipes, getRecipesForItem } from '@/data/helpers'
import data from '@/data/output.json'
import type { IItemSchema } from '@/scripts/bin/schema/IItemSchema'

export default async function Seasonal() {
	const items = (Object.values(data.items) as IItemSchema[])
		.filter(item => item.seasonal)
		.sort((a, b) => a.name.localeCompare(b.name))
	const buildings = buildingsWithRecipes()
		.filter(building => building.seasonal)
		.sort((a, b) => a.name.localeCompare(b.name))
	return (
		<>
			<main id="content">
				<div className="flex flex-col gap-3 py-2 w-full max-w-screen-md print:max-w-full bg-white [&>*:first-child]:break-before-page">
					{items.map(item => (
						<Item key={item.className} item={item} />
					))}
					{buildings.map(building => (
						<Building key={building.className} building={building} />
					))}
				</div>
			</main>
			<div className="sticky w-fit top-0 overflow-y-scroll pl-1 text-sm text-white h-dvh font-bold leading-none print:hidden">
				{items.map(item => (
					<Link
						className={`${getRecipesForItem(item.className).length ? 'block' : 'hidden [body.show-no-recipes_&]:block'} px-1 py-1.5 hover:underline`}
						key={item.className}
						href={`#${item.className}`}
					>
						{item.name}
					</Link>
				))}
				{buildings.map(building => (
					<Link className="block px-1 py-1.5 hover:underline" key={building.className} href={`#${building.className}`}>
						{building.name}
					</Link>
				))}
			</div>
		</>
	)
}
