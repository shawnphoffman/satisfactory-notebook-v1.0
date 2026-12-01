import { notFound } from 'next/navigation'

import Item from '@/components/Item'
import { getItemByClassName } from '@/data/helpers'

type Props = { params: Promise<{ className: string }> }

export default async function Page({ params }: Props) {
	const { className } = await params
	const item = getItemByClassName(className)
	if (!item) {
		notFound()
	}
	return (
		<main id="content">
			<div className="flex flex-col gap-3 py-2 w-full max-w-screen-md print:max-w-full bg-white">
				<Item item={item} alwaysShow />
			</div>
		</main>
	)
}
