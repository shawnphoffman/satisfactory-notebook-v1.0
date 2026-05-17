import { resolve } from 'node:path'
import { defineConfig } from 'vitest/config'

export default defineConfig({
	test: {
		include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
		exclude: ['node_modules', '.next', 'tests/**'],
	},
	resolve: {
		alias: {
			'@': resolve(__dirname, 'src'),
		},
	},
})
