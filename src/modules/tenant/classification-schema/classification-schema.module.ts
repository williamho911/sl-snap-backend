import { Module } from '@nestjs/common';
import { SharedModule } from '../../../shared/shared.module';
import { ClassificationSchemaController } from './classification-schema.controller';
import { ClassificationSchemaService } from './classification-schema.service';
import { ClassificationLabelController } from './classification-label.controller';
import { ClassificationLabelService } from './classification-label.service';
import { ProxyModule } from '../proxy/proxy.module';

@Module({
  controllers: [ClassificationSchemaController, ClassificationLabelController],
  providers: [ClassificationSchemaService, ClassificationLabelService],
  exports: [ClassificationSchemaService, ClassificationLabelService],
  imports: [SharedModule, ProxyModule],
})
export class ClassificationSchemaModule {}
