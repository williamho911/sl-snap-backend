import { IDocumentMetadata } from './IDocumentMetadata';

interface QueueMetadata {
  document: IDocumentMetadata;
}

export const QueueMetadata: QueueMetadata = {
  document: {
    queueName: 'documentActivity',
    documentActivity: {
      processDocumentMappings: 'processDocumentMappings',
    },
  },
};
