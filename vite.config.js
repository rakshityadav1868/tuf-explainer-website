import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

// /storybook and /compare are folders, so send the slash-less URL to the slash
// one (what GitHub Pages and Netlify do). Without this Vite's dev and preview
// servers answer /compare with the Storybook.
const addTrailingSlash = (req, res, next) => {
  const [path, query] = (req.url ?? '').split('?');
  if (path === '/compare' || path === '/storybook') {
    res.statusCode = 301;
    res.setHeader('Location', `${path}/${query ? `?${query}` : ''}`);
    res.end();
    return;
  }
  next();
};

const pageFolders = {
  name: 'page-folders-trailing-slash',
  // (Braces, no return: Vite treats a returned function as a post-middleware hook.)
  configureServer(server) { server.middlewares.use(addTrailingSlash); },
  configurePreviewServer(server) { server.middlewares.use(addTrailingSlash); },
};

export default defineConfig({
  plugins: [pageFolders],
  // Relative base so the built site works from any sub-path
  // (GitHub Pages project sites, Netlify previews).
  base: './',
  build: {
    outDir: 'dist',
    target: 'es2020',
    // One HTML entry per page: /, /storybook/ and /compare/.
    rollupOptions: {
      input: {
        main: page('./index.html'),
        storybook: page('./storybook/index.html'),
        compare: page('./compare/index.html'),
      },
    },
  },
});
