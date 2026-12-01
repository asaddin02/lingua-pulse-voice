/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['better-sqlite3', 'sharp', 'onnxruntime-node'],
  },
  webpack: (config, { isServer, webpack }) => {
    if (isServer) {
      config.externals = [...(config.externals || []), 'better-sqlite3'];
      config.resolve.alias = {
        ...config.resolve.alias,
        '@huggingface/transformers': false,
        sharp$: false,
        'onnxruntime-node$': false,
      };
    } else {
      config.resolve.alias = {
        ...config.resolve.alias,
        sharp$: false,
        'onnxruntime-node$': false,
      };
      // Mark pre-minified ONNX Runtime ESM assets (.mjs) as already minimized before SWC minification
      // (PROCESS_ASSETS_STAGE_OPTIMIZE runs before PROCESS_ASSETS_STAGE_OPTIMIZE_SIZE where Next.js SWC minifier runs).
      config.plugins.push({
        apply(compiler) {
          compiler.hooks.compilation.tap('SkipPreMinifiedOrtAssets', (compilation) => {
            compilation.hooks.processAssets.tap(
              {
                name: 'SkipPreMinifiedOrtAssets',
                stage: webpack.Compilation.PROCESS_ASSETS_STAGE_OPTIMIZE,
              },
              (assets) => {
                for (const name of Object.keys(assets)) {
                  if (name.endsWith('.mjs')) {
                    compilation.updateAsset(name, (src) => src, (info) => ({
                      ...info,
                      minimized: true,
                    }));
                  }
                }
              }
            );
          });
        },
      });
    }
    return config;
  },
};

export default nextConfig;
