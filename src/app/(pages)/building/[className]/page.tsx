import { notFound } from 'next/navigation'

import Building from '@/components/Building'
import { getBuildingByClassName } from '@/data/helpers'

type Props = { params: Promise<{ className: string }> }

export default async function Page({ params }: Props) {
	const { className } = await params
	const building = getBuildingByClassName(className)
	if (!building) {
		notFound()
	}
	return (
		<main id="content">
			<div className="flex flex-col gap-3 py-2 w-full max-w-screen-md print:max-w-full bg-white">
				<Building building={building} />
			</div>
		</main>
	)
}
