import { defineConfig, type ProxyOptions } from 'vite';
import deployment from './vercel.json' with { type: 'json' };

// The public GenLayer nodes accept JSON-RPC POST but reject browser OPTIONS.
const proxy = Object.fromEntries(deployment.rewrites.map(({ source, destination }) => {
  const upstream = new URL(destination);
  const options: ProxyOptions = {
    target: upstream.origin,
    changeOrigin: true,
    rewrite: () => upstream.pathname,
  };
  return ['^' + source + '$', options];
}));

export default defineConfig({ server: { proxy }, preview: { proxy } });
