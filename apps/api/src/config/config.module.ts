import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppConfig, validateEnv } from './app-config';

@Global()
@Module({
  imports: [ConfigModule.forRoot({ envFilePath: ['.env'], validate: validateEnv })],
  providers: [AppConfig],
  exports: [AppConfig],
})
export class AppConfigModule {}
