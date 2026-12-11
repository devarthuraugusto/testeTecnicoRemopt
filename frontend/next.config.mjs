const nextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/produtos',
        destination: 'http://backend:3001/produtos',
      },
      {
        source: '/api/pedidos',
        destination: 'http://backend:3001/pedidos',
      },
    ]
  },
}

export default nextConfig