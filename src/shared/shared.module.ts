import type { Provider } from '@nestjs/common';
import { Global, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ApiConfigService } from './services/api-config.service';
import { EncryptionService } from './services/encryption.service';
import { HealthController, SharedController } from './shared.controller';
import { MailerService } from './services/mailer.service';
import { DynamicUrlService } from './services/dynamic-url.service';
import { FileStorageService } from './services/file-storage.service';
import { ExcelStreamService } from './services/excel-stream.service';

const providers: Provider[] = [
  ApiConfigService,
  EncryptionService,
  MailerService,
  DynamicUrlService,
  FileStorageService,
  ExcelStreamService,
];

@Global()
@Module({
  controllers: [SharedController, HealthController],
  providers,
  imports: [CqrsModule],
  exports: [...providers, CqrsModule],
})
export class SharedModule {}
