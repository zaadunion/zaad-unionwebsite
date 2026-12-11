import type { Request, Response } from 'express';
import { createExpressApp } from '../server';

let appPromise: ReturnType<typeof createExpressApp> | null = null;

export default async function handler(req: Request, res: Response) {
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
}
