/**
 * Hair Try-On Service
 * Handles AI hairstyle preview requests via backend server (/api/try-on).
 */

const cache = new Map();
const queue = [];
let activeJobs = 0;
const MAX_CONCURRENT = 2;
const API_BASE = import.meta.env.VITE_TRY_ON_API_URL || 'http://127.0.0.1:8000';
const RENDERER_VERSION = 'local-sd-expanded-mask-v5';

function enqueue(task) {
  return new Promise((resolve, reject) => {
    queue.push({ task, resolve, reject });
    drainQueue();
  });
}

async function drainQueue() {
  while (activeJobs < MAX_CONCURRENT && queue.length > 0) {
    const job = queue.shift();
    activeJobs += 1;
    job.task()
      .then(job.resolve)
      .catch(job.reject)
      .finally(() => {
        activeJobs -= 1;
        drainQueue();
      });
  }
}

export async function generateHairstyleTryOn({ userPhotoUrl, styleName, gender }) {
  if (!userPhotoUrl || !styleName) return null;

  const photoKey = typeof userPhotoUrl === 'string' ? userPhotoUrl.slice(0, 100) : '';
  const cacheKey = `${RENDERER_VERSION}|${photoKey}|${styleName}|${gender}`;

  if (cache.has(cacheKey)) {
    return cache.get(cacheKey);
  }

  const promise = enqueue(async () => {
    try {
      const response = await fetch(`${API_BASE}/api/try-on`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageDataUrl: userPhotoUrl,
          styleName,
          gender
        })
      });

      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload.imageDataUrl) {
        return null;
      }
      return payload.imageDataUrl;
    } catch (err) {
      console.warn(`[tryOnService] Fetch warning for ${styleName}:`, err.message);
      return null;
    }
  });

  cache.set(cacheKey, promise);
  return promise;
}
