import { createExpressApp } from '../server.js';

let appPromise = null;

export default async function handler(req, res) {
  try {
    if (req.url) {
      try {
        const parsed = new URL(req.url, 'http://localhost');
        const vercelPath = parsed.searchParams.get('__vercel_path');
        if (vercelPath !== null) {
          parsed.searchParams.delete('__vercel_path');
          const cleanedPath = vercelPath.replace(/^\/+/, '');
          const query = parsed.searchParams.toString();
          req.url = `/api/${cleanedPath}${query ? `?${query}` : ''}`;
        }
      } catch {
        // Keep original req.url if URL parsing fails
      }
    }

    if (!appPromise) {
      appPromise = createExpressApp();
    }
    const app = await appPromise;
    return app(req, res);
  } catch (err) {
    console.error('Vercel API handler error:', err);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: err instanceof Error ? err.message : 'Serverless function invocation failed.',
        })
      );
    }
  }
}
