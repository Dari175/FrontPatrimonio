/**
 * Utilidad de caché de imágenes para optimizar la carga de imágenes en tablas
 */

interface ImageCacheEntry {
  count: number;
  images: any[];
  timestamp: number;
}

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutos

class ImageCacheManager {
  private cache = new Map<string, ImageCacheEntry>();
  private pendingRequests = new Map<string, Promise<any>>();

  get(key: string): ImageCacheEntry | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now - entry.timestamp > CACHE_DURATION) {
      this.cache.delete(key);
      return null;
    }

    return entry;
  }

  set(key: string, data: { count: number; images: any[] }): void {
    this.cache.set(key, {
      ...data,
      timestamp: Date.now(),
    });
  }

  has(key: string): boolean {
    return this.get(key) !== null;
  }

  getPendingRequest(key: string): Promise<any> | undefined {
    return this.pendingRequests.get(key);
  }

  setPendingRequest(key: string, promise: Promise<any>): void {
    this.pendingRequests.set(key, promise);
  }

  deletePendingRequest(key: string): void {
    this.pendingRequests.delete(key);
  }

  clear(): void {
    this.cache.clear();
    this.pendingRequests.clear();
  }

  clearExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > CACHE_DURATION) {
        this.cache.delete(key);
      }
    }
  }
}

export const imageCacheManager = new ImageCacheManager();

// Limpiar entradas expiradas cada 5 minutos
setInterval(() => {
  imageCacheManager.clearExpired();
}, 5 * 60 * 1000);
