import * as fs from 'fs'
import * as path from 'path'

import { fetchGreenyIcon, greenyUrl } from './greenyMirror'

export interface IconResolveOptions {
	/** Public dir where icons live (typically <repo>/public/images). */
	publicImagesDir: string
	/** Image mapping produced by parseDocs: className → { full, short }. */
	imageMapping: { [className: string]: { full: string; short: string } }
	/** When true, re-pull every icon from greeny even if a local PNG exists. */
	refreshAll?: boolean
}

export interface IconResolveResult {
	added: string[]
	skipped: string[]
	missing: string[]
}

/**
 * Walk the imageMapping and ensure a PNG exists at public/images/<short> for
 * every className. If absent (or refreshAll is set), try greeny/SatisfactoryTools.
 *
 * Non-destructive by default: existing PNGs are never overwritten unless
 * refreshAll is true.
 */
export async function resolveIcons(opts: IconResolveOptions): Promise<IconResolveResult> {
	const added: string[] = []
	const skipped: string[] = []
	const missing: string[] = []

	if (!fs.existsSync(opts.publicImagesDir)) {
		fs.mkdirSync(opts.publicImagesDir, { recursive: true })
	}

	for (const [className, paths] of Object.entries(opts.imageMapping)) {
		const target = path.join(opts.publicImagesDir, paths.short)
		if (!opts.refreshAll && fs.existsSync(target)) {
			skipped.push(paths.short)
			continue
		}

		const url = greenyUrl(className, 256)
		try {
			const buf = await fetchGreenyIcon(url)
			if (!buf) {
				missing.push(`${className} → ${paths.short}`)
				continue
			}
			fs.writeFileSync(target, buf)
			added.push(paths.short)
		} catch (err) {
			missing.push(`${className} → ${paths.short} (fetch failed: ${err instanceof Error ? err.message : String(err)})`)
		}
	}

	return { added, skipped, missing }
}
