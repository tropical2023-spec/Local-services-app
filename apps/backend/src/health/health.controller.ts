import { Controller, Get } from '@nestjs/common';

/**
 * Minimal liveness endpoint sufficient to verify the backend scaffold
 * starts and responds -- matches Phase 4 Section 4.28's /health/live,
 * built ahead of the rest of that module since T1 needs *something*
 * real to prove the NestJS app boots correctly.
 */
@Controller('health')
export class HealthController {
  @Get('live')
  live(): { status: 'ok' } {
    return { status: 'ok' };
  }
}
