import { resolve } from 'path'

import react from '@vitejs/plugin-react'

export default {
  main: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'src/main/index.html'),
      },
    },
  },
  preload: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'src/preload/index.ts'),
      },
    },
  },
  renderer: {
    rollupOptions: {
      input: {
        index: resolve(__dirname, 'src/renderer/index.html'),
      },
    },
  },
}
