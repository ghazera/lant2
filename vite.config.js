import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import { seoPlugin } from './scripts/seo-plugin.mjs';

const pages = ['index', 'domaine', 'histoire', 'tarifs', 'alentours', 'contact'];
const publicInputs = Object.fromEntries(['fr', 'en', 'nl'].flatMap(lang => pages.map(name => [lang === 'fr' ? name : `${lang}-${name}`, resolve(import.meta.dirname, lang === 'fr' ? `${name}.html` : `${lang}/${name}.html`)])));

export default defineConfig({
  plugins: [seoPlugin()],
  build: {
    rollupOptions: {
      input: { ...publicInputs, admin: resolve(import.meta.dirname, 'admin.html') }
    }
  }
});
