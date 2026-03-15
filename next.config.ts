import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // Allow fetch calls to the Hugging Face Spaces backend.
  // Replace the placeholder URL below with your actual HF Space URL
  // after deploying the backend (step 4 of the deployment guide).
  async headers() {
    return []
  },
}

export default nextConfig
