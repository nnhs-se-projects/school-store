import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Item photos are resized in the browser to well under 2 MB; this leaves room
      // for the rest of the form. nginx's client_max_body_size must be at least this.
      bodySizeLimit: "3mb",
    },
  },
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
