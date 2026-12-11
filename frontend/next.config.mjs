const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/produtos',
        destination: 'http://backend:3001/produtos',
      },
    ]
  },
}

export default nextConfig