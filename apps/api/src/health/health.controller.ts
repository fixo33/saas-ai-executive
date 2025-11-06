import { Controller, Get } from '@nestjs/common'
import { CacheService } from '../common/services/cache.service'

@Controller('health')
export class HealthController {
  constructor(private readonly cache: CacheService) {}

  @Get()
  check() {
    return { status: 'ok', timestamp: new Date().toISOString() }
  }

  @Get('redis')
  async checkRedis() {
    const isAvailable = this.cache.isRedisAvailable()
    const stats = await this.cache.getStats()

    return {
      status: isAvailable ? 'healthy' : 'unhealthy',
      timestamp: new Date().toISOString(),
      details: stats,
    }
  }
}
