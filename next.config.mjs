const nextConfig = {
  reactStrictMode: false,
  allowedDevOrigins: ['acceptant-pervasively-eleonore.ngrok-free.dev'],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};
export default nextConfig;
