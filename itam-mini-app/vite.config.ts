import react from '@vitejs/plugin-react'
<<<<<<< HEAD
import tailwindcss from '@tailwindcss/vite'
=======
>>>>>>> origin/main
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
<<<<<<< HEAD
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
=======
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
>>>>>>> origin/main
})
