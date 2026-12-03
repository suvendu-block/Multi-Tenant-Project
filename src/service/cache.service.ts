import Redis from "ioredis";

class CacheService {
  private redis: any = null;
  private connected = false;

  async connect() {
    if (this.connected) return;

    try {
      this.redis = new (Redis as any)({
        host: process.env.REDIS_HOST || "localhost",
        port: parseInt(process.env.REDIS_PORT || "6379", 10),
        password: process.env.REDIS_PASSWORD || undefined,
        db: parseInt(process.env.REDIS_DB || "0", 10),
        retryStrategy: (times: number) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3,
      });

      this.redis.on("error", (err: any) => {
        console.error("[Redis] Connection error:", err.message);
      });

      this.redis.on("connect", () => {
        console.log("[Redis] Connected successfully");
      });

      await this.redis.ping();
      this.connected = true;
    } catch (error) {
      console.error("[Redis] Failed to connect:", error);
      this.connected = false;
    }
  }

  async disconnect() {
    if (this.redis) {
      await this.redis.quit();
      this.redis = null;
      this.connected = false;
    }
  }

  isConnected(): boolean {
    return this.connected;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.redis) return null;
    try {
      const value = await this.redis.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      console.error("[Redis] Get error:", error);
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds = 300): Promise<boolean> {
    if (!this.redis) return false;
    try {
      await this.redis.setex(key, ttlSeconds, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("[Redis] Set error:", error);
      return false;
    }
  }

  async del(key: string): Promise<boolean> {
    if (!this.redis) return false;
    try {
      await this.redis.del(key);
      return true;
    } catch (error) {
      console.error("[Redis] Del error:", error);
      return false;
    }
  }

  async delPattern(pattern: string): Promise<boolean> {
    if (!this.redis) return false;
    try {
      const keys = await this.redis.keys(pattern);
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
      return true;
    } catch (error) {
      console.error("[Redis] DelPattern error:", error);
      return false;
    }
  }

  async exists(key: string): Promise<boolean> {
    if (!this.redis) return false;
    try {
      const result = await this.redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error("[Redis] Exists error:", error);
      return false;
    }
  }

  async incr(key: string): Promise<number> {
    if (!this.redis) return 0;
    try {
      return await this.redis.incr(key);
    } catch (error) {
      console.error("[Redis] Incr error:", error);
      return 0;
    }
  }

  async expire(key: string, seconds: number): Promise<boolean> {
    if (!this.redis) return false;
    try {
      await this.redis.expire(key, seconds);
      return true;
    } catch (error) {
      console.error("[Redis] Expire error:", error);
      return false;
    }
  }

  async mget<T>(keys: string[]): Promise<(T | null)[]> {
    if (!this.redis) return keys.map(() => null);
    try {
      const values = await this.redis.mget(...keys);
      return values.map((v: any) => v ? JSON.parse(v) : null);
    } catch (error) {
      console.error("[Redis] Mget error:", error);
      return keys.map(() => null);
    }
  }

  async mset(entries: { key: string; value: any; ttl?: number }[]): Promise<boolean> {
    if (!this.redis) return false;
    try {
      const pipeline = this.redis.pipeline();
      for (const entry of entries) {
        pipeline.setex(entry.key, entry.ttl || 300, JSON.stringify(entry.value));
      }
      await pipeline.exec();
      return true;
    } catch (error) {
      console.error("[Redis] Mset error:", error);
      return false;
    }
  }
}

export const cacheService = new CacheService();