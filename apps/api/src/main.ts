import { ConsoleLogger, type LogLevel as NestLogLevel, Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { AppConfig, type LogLevel } from './config/app-config';
import { configureApp } from './configure-app';

/** Levels at or above the configured one. */
const LEVELS: Record<LogLevel, NestLogLevel[]> = {
  debug: ['debug', 'log', 'warn', 'error', 'fatal'],
  log: ['log', 'warn', 'error', 'fatal'],
  warn: ['warn', 'error', 'fatal'],
  error: ['error', 'fatal'],
};

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const config = app.get(AppConfig);
  app.useLogger(
    new ConsoleLogger({ json: config.nodeEnv === 'production', logLevels: LEVELS[config.logLevel] }),
  );
  configureApp(app);
  await app.listen(config.port);
  Logger.log(`[Bootstrap] API listening on port ${config.port}`);
}

void bootstrap();
