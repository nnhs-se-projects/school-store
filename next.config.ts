import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // next/image may only optimize these local paths.
    localPatterns: [
      // Photos in public/img, with no query string.
      { pathname: "/img/**", search: "" },
      // Item photos from MongoDB. They carry ?v=<updatedAt>, which changes
      // whenever the photo does, so any query string is allowed.
      { pathname: "/api/items/**" },
    ],
  },
};

export default nextConfig;
