import { Module } from '@nestjs/common';
import { AmaController } from './ama.controller';
import { AmaService } from './ama.service';
import { ClassificationSchemaModule } from '../classification-schema/classification-schema.module';
import { DocumentModule } from '../document/document.module';
import { AuthModule } from '../auth/auth.module';
import { SharedModule } from '../../../shared/shared.module';
import { RedisModule } from '../../../redis/redis.module';

@Module({
  imports: [
    ClassificationSchemaModule, 
    DocumentModule,
    SharedModule,
    RedisModule
  ],
  controllers: [AmaController],
  providers: [AmaService],
  exports: [AmaService],
})
export class AmaModule {}