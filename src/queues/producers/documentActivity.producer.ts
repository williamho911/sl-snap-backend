import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { QueueMetadata } from '../metadata/QueueMetadata';
import * as Bull from 'bull';

@Injectable()
export class DocumentActivityProducer {
  private readonly logger = new Logger(DocumentActivityProducer.name);
  constructor(
    @InjectQueue(QueueMetadata.document.queueName) private q: Bull.Queue,
  ) {}

  processDocumentMappings(documentId: string, fields: string) {
    if (!this.q) {
      this.logger.error(
        `Queue ${QueueMetadata.document.queueName} not available`,
      );
      throw new Error('Queue not available');
    }

    this.logger.log('Loggingx from bg job', documentId, fields);

    return this.q.add(
      QueueMetadata.document.documentActivity.processDocumentMappings,
      { documentId, fields },
      {
        jobId: documentId,
      },
    );
  }
}
