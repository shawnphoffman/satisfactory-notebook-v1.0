'use client'

import './CommandPalette.css'

import { Command } from 'cmdk'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { buildingsWithRecipes, getRecipesForItem } from '@/data/helpers'
import data from '@/data/output.json'

import ItemImage from './ItemImage'

type Entry = {
	key: string
	className: string
	name: string
	kind: 'item' | 'building' | 'seasonal'
}

export function CommandPalette() {
	const router = useRouter()
	const listRef = useRef<HTMLDivElement>(null)

	const entries = useMemo<Entry[]>(() => {
		const items: Entry[] = Object.entries(data.items).map(([key, value]) => ({
			key,
			className: value.className,
			name: value.name,
			kind: 'seasonal' in value && (value as { seasonal?: boolean }).seasonal ? 'seasonal' : 'item',
		}))
		const buildings: Entry[] = buildingsWithRecipes().map(b => ({
			key: b.className,
			className: b.className,
			name: b.name,
			kind: 'building',
		}))
		return [...items, ...buildings].sort((a, b) => a.name.localeCompare(b.name))
	}, [])

	const [open, setOpen] = useState(false)

	useEffect(() => {
		const down = (e: KeyboardEvent) => {
			if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
				e.preventDefault()
				setOpen(open => !open)
			}
		}
		document.addEventListener('keydown', down)
		return () => document.removeEventListener('keydown', down)
	}, [])

	const scrollUp = useCallback(() => {
		requestAnimationFrame(() => {
			listRef.current?.scrollTo({ top: 0 })
		})
	}, [])

	const handleSelect = useCallback(
		(item: string, kind: Entry['kind']) => {
			// Items without recipes may be hidden on the list pages, so send those to their own page
			const href =
				kind === 'building'
					? `/building/${item}`
					: !getRecipesForItem(item).length
						? `/item/${item}`
						: kind === 'seasonal'
							? `/seasonal#${item}`
							: `/#${item}`
			router.push(href)
			setOpen(false)
		},
		[router]
	)

	return (
		<Command.Dialog open={open} onOpenChange={setOpen} className="vercel">
			<Command.Input onValueChange={scrollUp} />

			<Command.List ref={listRef}>
				{entries.map(entry => (
					<Command.Item
						key={entry.key}
						keywords={[entry.name, entry.kind]}
						value={entry.key}
						onSelect={() => handleSelect(entry.key, entry.kind)}
					>
						<span>
							{entry.name}
							{entry.kind === 'building' && <span className="ml-2 text-xs italic opacity-60">building</span>}
							{entry.kind === 'seasonal' && <span className="ml-2 text-xs italic opacity-60">seasonal</span>}
						</span>
						<ItemImage itemClass={entry.className} width={36} height={36} />
					</Command.Item>
				))}
				<Command.Empty>Try again, Pioneer...</Command.Empty>
			</Command.List>
		</Command.Dialog>
	)
}
