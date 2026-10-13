import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    rollupOptions: {
      input: Object.fromEntries(['index', 'domaine', 'histoire', 'tarifs', 'alentours', 'contact', 'admin'].map(name => [name, resolve(import.meta.dirname, `${name}.html`)]))
    }
  }
});
