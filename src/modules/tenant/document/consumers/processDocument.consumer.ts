import { Process, Processor } from '@nestjs/bull';
import { QueueMetadata } from '../../../../queues/metadata/QueueMetadata';
// import { Logger } from '@nestjs/common';
import * as Bull from 'bull';

@Processor(QueueMetadata.document.queueName)
export class ProcessDocumentConsumer {
  // private readonly logger = new Logger(ProcessDocumentConsumer.name);

  constructor() {}

  @Process({
    name: QueueMetadata.document.documentActivity.processDocumentMappings,
    concurrency: 1,
  })
  async documentUploaded(job: Bull.Job<{ documentId: string }>) {
    console.log('processing... ', job.id);
  }
}
