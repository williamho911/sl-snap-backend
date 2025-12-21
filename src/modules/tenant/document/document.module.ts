import { Module } from '@nestjs/common';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { SharedModule } from '../../../shared/shared.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProcessDocumentConsumer } from './consumers/processDocument.consumer';
import { QueueModule } from '../../../queues/queue.module';
import { DocumentEntity } from './entities/document.entity';
import { DocumentFieldValueEntity } from './entities/documentField.entity';
import { DocumentClassifierEntity } from './entities/documentClassifier.entity';
import { ClassifierTemplateEntity } from './entities/classifierTemplate.entity';
import { ClassifierTemplateService } from './classifierTemplate.service';
import { ClassifierService } from '../../../services/classifier.service';

@Module({
  controllers: [DocumentController],
  providers: [
    DocumentService,
    ClassifierTemplateService,
    ClassifierService,
    ProcessDocumentConsumer,
  ],
  exports: [DocumentService, ClassifierTemplateService, ClassifierService],
  imports: [
    TypeOrmModule.forFeature([
      DocumentEntity,
      DocumentFieldValueEntity,
      DocumentClassifierEntity,
      ClassifierTemplateEntity,
    ]),
    SharedModule,
    QueueModule,
  ],
})
export class DocumentModule {}
