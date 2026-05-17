/** @type {import('next').NextConfig} */
const nextConfig = {
	images: {
		formats: ['image/avif', 'image/webp'],
		remotePatterns: [],
	},
	experimental: {
		optimizePackageImports: ['@fortawesome/react-fontawesome'],
	},
}

export default nextConfig
