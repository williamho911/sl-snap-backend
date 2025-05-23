import { IQueueMetadata } from './IQueueMetadata';

export interface IDocumentMetadata extends IQueueMetadata {
  documentActivity: {
    processDocumentMappings: string;
  };
}
