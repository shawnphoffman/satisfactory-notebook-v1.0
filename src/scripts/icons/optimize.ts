import * as fs from 'fs'
import * as path from 'path'
import sharp from 'sharp'

export interface OptimizeOptions {
	publicImagesDir: string
	/** Only optimize these filenames (PNG basenames). Pass an empty array to skip. */
	files: string[]
}

export interface OptimizeResult {
	processed: number
	skipped: number
	errors: { file: string; message: string }[]
}

/**
 * For each PNG in `files`, ensure sibling AVIF and WebP variants exist next to
 * it in publicImagesDir. The original PNG is preserved. Skips files whose
 * AVIF + WebP siblings are both newer than the PNG.
 *
 * <picture> elements in <ItemImage> point at the explicit triple, so this
 * produces three files per className: foo.png, foo.webp, foo.avif.
 */
export async function optimizeIcons(opts: OptimizeOptions): Promise<OptimizeResult> {
	const result: OptimizeResult = { processed: 0, skipped: 0, errors: [] }
	for (const file of opts.files) {
		const src = path.join(opts.publicImagesDir, file)
		if (!fs.existsSync(src)) {
			result.errors.push({ file, message: 'source PNG missing' })
			continue
		}
		const base = file.replace(/\.png$/i, '')
		const webp = path.join(opts.publicImagesDir, `${base}.webp`)
		const avif = path.join(opts.publicImagesDir, `${base}.avif`)

		const srcMtime = fs.statSync(src).mtimeMs
		const webpFresh = fs.existsSync(webp) && fs.statSync(webp).mtimeMs >= srcMtime
		const avifFresh = fs.existsSync(avif) && fs.statSync(avif).mtimeMs >= srcMtime
		if (webpFresh && avifFresh) {
			result.skipped++
			continue
		}

		try {
			const input = sharp(src)
			await Promise.all([
				input.clone().webp({ quality: 80 }).toFile(webp),
				input.clone().avif({ quality: 60 }).toFile(avif),
			])
			result.processed++
		} catch (err) {
			result.errors.push({ file, message: err instanceof Error ? err.message : String(err) })
		}
	}
	return result
}
