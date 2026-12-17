import type { NextConfig } from "next";
import { readdirSync } from "node:fs";

const config: NextConfig = {
  async rewrites() {
    return readdirSync("public", { recursive: true, encoding: "utf8" })
      .filter(file => file.endsWith(".html"))
      .map(file => {
        const path = "/" + file.replaceAll("\\", "/");
        return { source: path === "/home.html" ? "/" : path.slice(0,-5), destination: path };
      });
  },
};
export default config;
