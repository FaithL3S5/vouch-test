import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { configureApp } from './configure-app.js';
import { writeLog } from './logging/structured-log.js';

const port = Number(process.env.PORT) || 3000;
const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  logger: ['error', 'warn'],
  bodyParser: false,
});
configureApp(app);
await app.listen(port, '0.0.0.0');
writeLog('info', 'server.started', { port });
