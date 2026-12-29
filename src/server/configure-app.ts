import { resolve } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';

export function configureApp(app: NestExpressApplication): void {
  app.set('trust proxy', 1);
  app.useBodyParser('json', { limit: '1mb' });
  app.useStaticAssets(resolve('dist/client'));
}
