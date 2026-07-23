import { Module } from '@nestjs/common';
import { HealthModule } from './health/health.module';

/**
 * T1 scope: only the Health module is real. Every future module
 * (auth, conversations, messages, notifications, etc.) gets its own
 * folder under src/ starting in T3/T4 -- this file is where each gets
 * registered as it's built, per "establish folder boundaries for future
 * modules without implementing their business logic."
 */
@Module({
  imports: [HealthModule],
})
export class AppModule {}
