import { readFile } from 'node:fs/promises';
import { Controller, Get, Query } from '@nestjs/common';

@Controller()
export class SampleController {
  @Get('sample')
  async getSample(@Query('morningDate') morningDate?: string) {
    const [structured, proseText] = await Promise.all([
      readFile('data/events.json', 'utf8'),
      readFile('data/night-logs.md', 'utf8'),
    ]);
    const { hotel, events } = JSON.parse(structured);
    return { hotel, events, proseText, morningDate };
  }
}
