import { Module } from '@nestjs/common';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { SharedModule } from '../../../shared/shared.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DocumentEntity } from './entities/document.entity';
import { ProcessDocumentConsumer } from './consumers/processDocument.consumer';
import { QueueModule } from '../../../queues/queue.module';

@Module({
  controllers: [DocumentController],
  providers: [DocumentService, ProcessDocumentConsumer],
  exports: [DocumentService],
  imports: [
    TypeOrmModule.forFeature([DocumentEntity]),
    SharedModule,
    QueueModule,
  ],
})
export class DocumentModule {}
