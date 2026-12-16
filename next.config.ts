import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async headers(){return [
    {source:'/beheer/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]},
    {source:'/voorbeeld/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]},
    {source:'/api/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]},
  ]},
};

export default nextConfig;
