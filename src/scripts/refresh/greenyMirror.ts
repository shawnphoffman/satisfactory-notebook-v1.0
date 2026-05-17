const RAW_BASE = 'https://raw.githubusercontent.com/greeny/SatisfactoryTools/master/www/assets/images'

/**
 * Translate a Satisfactory className to greeny/SatisfactoryTools's normalized
 * filename convention. Greeny lowercases the className and replaces underscores
 * with dashes, then appends a size suffix. All assets (items, buildings,
 * equipment) live under www/assets/images/items/ in their tree.
 *
 * Examples:
 *   Desc_NuclearWaste_C → desc-nuclearwaste-c_256.png
 *   Desc_ConstructorMk1_C → desc-constructormk1-c_256.png
 *   BP_EquipmentDescriptorZipline_C → bp-equipmentdescriptorzipline-c_256.png
 */
export function greenyFilename(className: string, size: 64 | 256 = 256): string {
	return `${className.toLowerCase().replace(/_/g, '-')}_${size}.png`
}

export function greenyUrl(className: string, size: 64 | 256 = 256): string {
	return `${RAW_BASE}/items/${greenyFilename(className, size)}`
}

/**
 * Fetch a binary asset from greeny's mirror with a small retry loop.
 * Returns null on 404 (icon doesn't exist there). Throws on persistent
 * network errors.
 */
export async function fetchGreenyIcon(url: string, attempts = 3): Promise<Buffer | null> {
	let lastError: unknown
	for (let attempt = 1; attempt <= attempts; attempt++) {
		try {
			const res = await fetch(url)
			if (res.status === 404) return null
			if (!res.ok) {
				throw new Error(`HTTP ${res.status} ${res.statusText} for ${url}`)
			}
			const ab = await res.arrayBuffer()
			return Buffer.from(ab)
		} catch (err) {
			lastError = err
			if (attempt < attempts) {
				await new Promise(r => setTimeout(r, 500 * attempt))
			}
		}
	}
	throw lastError instanceof Error ? lastError : new Error(`Failed to fetch ${url}: ${String(lastError)}`)
}
