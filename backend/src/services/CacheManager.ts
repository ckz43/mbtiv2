import { DatabaseManager } from './DatabaseManager'

interface CacheEntry<T> {
  data: T
  expiry: number
  createdAt: number
}

/**
 * 简单的内存缓存管理器
 * 用于缓存频繁查询的数据，提升API响应性能
 */
export class CacheManager {
  private static instance: CacheManager
  private cache: Map<string, CacheEntry<any>> = new Map()
  private readonly DEFAULT_TTL = 5 * 60 * 1000 // 5分钟默认缓存时间
  private cleanupTimer: NodeJS.Timeout | null = null

  private constructor() {
    // 每分钟清理一次过期缓存
    this.cleanupTimer = setInterval(() => {
      this.cleanupExpiredEntries()
    }, 60 * 1000)
  }

  static getInstance(): CacheManager {
    if (!this.instance) {
      this.instance = new CacheManager()
    }
    return this.instance
  }

  /**
   * 设置缓存
   */
  set<T>(key: string, data: T, ttlMs: number = this.DEFAULT_TTL): void {
    const entry: CacheEntry<T> = {
      data,
      expiry: Date.now() + ttlMs,
      createdAt: Date.now()
    }
    this.cache.set(key, entry)
  }

  /**
   * 获取缓存
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key)
    if (!entry) {
      return null
    }

    // 检查是否过期
    if (Date.now() > entry.expiry) {
      this.cache.delete(key)
      return null
    }

    return entry.data as T
  }

  /**
   * 删除缓存
   */
  delete(key: string): boolean {
    return this.cache.delete(key)
  }

  /**
   * 清空缓存
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * 获取缓存统计信息
   */
  getStats(): { size: number; keys: string[] } {
    return {
      size: this.cache.size,
      keys: Array.from(this.cache.keys())
    }
  }

  /**
   * 清理过期条目
   */
  private cleanupExpiredEntries(): void {
    const now = Date.now()
    let cleanedCount = 0

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiry) {
        this.cache.delete(key)
        cleanedCount++
      }
    }

    if (cleanedCount > 0) {
      console.log(`🧹 清理了 ${cleanedCount} 个过期缓存条目`)
    }
  }

  /**
   * 缓存包装器 - 自动缓存数据库查询结果
   */
  async withCache<T>(
    key: string,
    fetchFn: () => Promise<T>,
    ttlMs: number = this.DEFAULT_TTL
  ): Promise<T> {
    // 先尝试从缓存获取
    const cached = this.get<T>(key)
    if (cached !== null) {
      return cached
    }

    // 缓存未命中，执行查询
    const data = await fetchFn()
    
    // 存入缓存
    this.set(key, data, ttlMs)
    
    return data
  }

  /**
   * 智能缓存键生成器
   */
  static generateKey(prefix: string, ...params: (string | number)[]): string {
    return `${prefix}:${params.join(':')}`
  }

  /**
   * 关闭缓存管理器
   */
  destroy(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer)
      this.cleanupTimer = null
    }
    this.clear()
  }
}
