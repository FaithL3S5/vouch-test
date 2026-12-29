import { randomUUID } from 'node:crypto';
import { BadRequestException, Body, Controller, HttpCode, Inject, Post } from '@nestjs/common';
import type { Handover } from '../../shared/handover.js';
import { writeLog } from '../logging/structured-log.js';
import { handoverRequestSchema } from './handover-request.js';
import { HandoverService } from './handover.service.js';

@Controller()
export class HandoverController {
  constructor(@Inject(HandoverService) private readonly handoverService: HandoverService) {}

  @Post('handover')
  @HttpCode(200)
  async createHandover(@Body() body: unknown): Promise<Handover> {
    const requestId = randomUUID();
    const parsed = handoverRequestSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues.map(({ path, message }) => ({
        field: path.join('.'),
        message,
      }));
      const fields = issues.map(({ field }) => field);
      writeLog('warn', 'handover.rejected', { requestId, fields });
      throw new BadRequestException({ error: 'Invalid handover request.', requestId, issues });
    }
    return this.handoverService.generate(parsed.data, requestId);
  }
}
