export default function parseBlueprintClass(blueprint: string): string {
	if (blueprint === null) {
		return ''
	}
	let match = blueprint?.match(/"(.*?)"/)
	if (!match) {
		match = ['', blueprint]
	}
	if (match) {
		const parts = match[1]?.split('.')
		if (parts) {
			// Class references look like "...Class'/Game/Path/Desc_X.Desc_X_C'", so the
			// last segment carries the reference's closing quote.
			return parts[parts.length - 1].replace(/'+$/, '')
		}
	}
	return 'Undefined'
}
