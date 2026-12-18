import { defineConfig } from 'vite'

import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({mode}) => mode === 'offline' ? {
  base: './',
  plugins: [viteSingleFile()],
  build: { outDir: 'dist-offline', reportCompressedSize: false },
} : {
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/three/build/three.core')) return 'three-core'
          if (id.includes('/three/build/three.module')) return 'three-renderer'
        },
      },
    },
  },
})
