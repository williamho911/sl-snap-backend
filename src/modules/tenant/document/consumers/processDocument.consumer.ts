import { Process, Processor } from '@nestjs/bull';
import { QueueMetadata } from '../../../../queues/metadata/QueueMetadata';
import * as Bull from 'bull';
import { getTenantConnection } from '../../../tenancy/tenancy.utils';

@Processor(QueueMetadata.document.queueName)
export class ProcessDocumentConsumer {
  // private readonly logger = new Logger(ProcessDocumentConsumer.name);

  constructor() {}

  @Process({
    name: QueueMetadata.document.documentActivity.processDocumentMappings,
    concurrency: 1,
  })
  async documentUploaded(
    job: Bull.Job<{ documentId: string; fields: string }>,
  ) {
    const tenantConnection = await getTenantConnection('cmrs');
    await tenantConnection.query('SELECT 1');

    const parsedFields = JSON.parse(job.data.fields);
    console.log('Parsed Document Fields', parsedFields);
  }
}
