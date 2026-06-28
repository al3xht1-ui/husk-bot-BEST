import * as esbuild from "esbuild";
import { existsSync, mkdirSync } from "fs";

if (!existsSync("dist")) mkdirSync("dist");

const sharedConfig = {
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node20",
  sourcemap: true,
  external: ["canvas", "node-gyp"],
  banner: {
    js: `import { createRequire } from 'module'; const require = createRequire(import.meta.url);`,
  },
};

await esbuild.build({
  ...sharedConfig,
  entryPoints: ["src/index.ts"],
  outfile: "dist/index.js",
});

await esbuild.build({
  ...sharedConfig,
  entryPoints: ["src/deploy-commands.ts"],
  outfile: "dist/deploy-commands.js",
});

console.log("Build complete");
