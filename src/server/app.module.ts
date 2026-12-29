import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ENTRY_LABELER } from './handover/extraction/entry-labeler.js';
import { FactExtractor } from './handover/extraction/fact-extractor.js';
import { GroqLabeler } from './handover/extraction/groq-labeler.js';
import { HandoverController } from './handover/handover.controller.js';
import { HandoverService } from './handover/handover.service.js';
import { SampleController } from './sample/sample.controller.js';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 30 }])],
  controllers: [HandoverController, SampleController],
  providers: [
    HandoverService,
    FactExtractor,
    { provide: ENTRY_LABELER, useClass: GroqLabeler },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
