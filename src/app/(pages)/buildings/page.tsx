import Link from 'next/link'

import Building from '@/components/Building'
import { buildingsWithRecipes } from '@/data/helpers'

export default async function Buildings() {
	const buildings = buildingsWithRecipes()
		.filter(building => !building.seasonal)
		.sort((a, b) => a.name.localeCompare(b.name))
	return (
		<>
			<main id="content">
				<div className="flex flex-col gap-3 py-2 w-full max-w-screen-md print:max-w-full bg-white [&>*:first-child]:break-before-page">
					{buildings.map(building => (
						<Building key={building.className} building={building} />
					))}
				</div>
			</main>
			<div className="sticky w-fit top-0 overflow-y-scroll pl-1 text-sm text-white h-dvh font-bold leading-none print:hidden">
				{buildings.map(building => (
					<Link className="block px-1 py-1.5 hover:underline" key={building.className} href={`#${building.className}`}>
						{building.name}
					</Link>
				))}
			</div>
		</>
	)
}
