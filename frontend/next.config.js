/** @type {import('next').NextConfig} */
const nextConfig = {
  // The results page belongs to the first version and needs its server, so old links go to the game.
  async redirects() {
    return [{ source: "/results", destination: "/", permanent: false }];
  },
};

module.exports = nextConfig;
