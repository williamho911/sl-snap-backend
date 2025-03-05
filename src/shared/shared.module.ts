import type { Provider } from '@nestjs/common';
import { Global, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ApiConfigService } from './services/api-config.service';
import { EncryptionService } from './services/encryption.service';
import {HealthController, SharedController} from "./shared.controller";

const providers: Provider[] = [ApiConfigService, EncryptionService];

@Global()
@Module({
  controllers: [SharedController, HealthController],
  providers,
  imports: [CqrsModule],
  exports: [...providers, CqrsModule],
})
export class SharedModule {}
