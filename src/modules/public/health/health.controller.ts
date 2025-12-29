import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { getConnectionStats } from '../../tenancy/tenancy.utils';

@ApiTags('Health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Basic health check' })
  @ApiResponse({ status: 200, description: 'Service is healthy' })
  healthCheck() {
    return {
      status: 'ok',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };
  }

  @Get('ready')
  @ApiOperation({ summary: 'Readiness probe for ECS/K8s' })
  @ApiResponse({ status: 200, description: 'Service is ready' })
  readinessCheck() {
    try {
      const connectionStats = getConnectionStats();

      // Check if we have at least one connection
      const hasConnections = connectionStats.length > 0;
      const allConnected = connectionStats.every(conn => conn.isConnected);

      if (!hasConnections || !allConnected) {
        return {
          ready: false,
          reason: 'Database connections not ready',
          connections: connectionStats,
        };
      }

      return {
        ready: true,
        timestamp: new Date().toISOString(),
        connections: connectionStats.length,
      };
    } catch (error: any) {
      return {
        ready: false,
        error: error.message,
      };
    }
  }

  @Get('live')
  @ApiOperation({ summary: 'Liveness probe for ECS/K8s' })
  @ApiResponse({ status: 200, description: 'Service is alive' })
  livenessCheck() {
    return {
      alive: true,
      timestamp: new Date().toISOString(),
      pid: process.pid,
    };
  }

  @Get('connections')
  @ApiOperation({ summary: 'Get database connection pool statistics' })
  @ApiResponse({ status: 200, description: 'Connection statistics' })
  connectionStats() {
    const stats = getConnectionStats();

    const summary = {
      totalConnections: stats.reduce((sum, conn) => sum + conn.totalCount, 0),
      totalIdle: stats.reduce((sum, conn) => sum + conn.idleCount, 0),
      totalWaiting: stats.reduce((sum, conn) => sum + conn.waitingCount, 0),
      poolSizeSum: stats.reduce((sum, conn) => sum + conn.poolSize, 0),
      schemas: stats.length,
    };

    return {
      timestamp: new Date().toISOString(),
      summary,
      connections: stats,
    };
  }
}
