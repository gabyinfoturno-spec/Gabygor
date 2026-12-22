import type { NextConfig } from "next";

// Las fotos de los productos se sirven desde el storage de Supabase
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [new URL("/storage/v1/object/public/productos/**", supabaseUrl)]
      : [],
  },
};

export default nextConfig;
