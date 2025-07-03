import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SharedModule } from '../../../shared/shared.module';
import { CustomFieldsController } from './custom-fields.controller';
import { CustomFieldsService } from './custom-fields.service';
import { CustomFieldEntity } from './entities/custom-field.entity';
import { ProxyModule } from '../proxy/proxy.module';

@Module({
  controllers: [CustomFieldsController],
  providers: [CustomFieldsService],
  exports: [CustomFieldsService],
  imports: [
    TypeOrmModule.forFeature([CustomFieldEntity]),
    SharedModule,
    ProxyModule,
  ],
})
export class CustomFieldsModule {}
