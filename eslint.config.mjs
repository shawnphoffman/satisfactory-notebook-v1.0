import { FlatCompat } from '@eslint/eslintrc'
import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import globals from 'globals'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const compat = new FlatCompat({
	baseDirectory: __dirname,
	recommendedConfig: js.configs.recommended,
})

export default [
	{
		ignores: [
			'.next/**',
			'node_modules/**',
			'public/**',
			'src/data/output.json',
			'src/data/imageMapping.json',
			'src/data/en-US.json',
			'src/scripts/mine/**',
		],
	},
	js.configs.recommended,
	...compat.extends('next/core-web-vitals', 'next/typescript'),
	{
		plugins: {
			'simple-import-sort': simpleImportSort,
		},
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node,
			},
		},
		rules: {
			'simple-import-sort/imports': 'warn',
			'simple-import-sort/exports': 'warn',
			'react/no-unescaped-entities': 'warn',
			'@typescript-eslint/no-explicit-any': 'off',
		},
	},
	{
		files: ['src/scripts/**/*.ts'],
		rules: {
			'no-fallthrough': 'off',
			'no-prototype-builtins': 'off',
			'no-useless-escape': 'off',
		},
	},
	prettier,
]
