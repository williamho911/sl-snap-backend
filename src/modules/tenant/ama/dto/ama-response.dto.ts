export class AmaResponseDto {
  success: boolean;
  message?: string;
  data?: any;
  error?: string;
  model?: string;
  responseFormat?: string;
  processingTime?: number;
  sources?: AmaSourceDto[];
  thinking?: string;
}

export class AmaSourceDto {
  uid: string;
  text: string;
  metadata?: Record<string, any>;
  documentId?: string;
  classificationSchemaId?: string;
}

export class AmaStreamResponseDto {
  type: 'chunk' | 'complete' | 'error';
  content?: string;
  error?: string;
  sources?: AmaSourceDto[];
  metadata?: Record<string, any>;
}
