import type { NextConfig } from "next";

const config: NextConfig = {
  reactStrictMode: true,
  // The city dataset is a large CommonJS module that only ever runs on the
  // server; bundling it into the client would ship ~2 MB for an autocomplete.
  serverExternalPackages: ["city-timezones"],
};

export default config;
