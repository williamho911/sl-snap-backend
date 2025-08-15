import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AskQuestionDto, AmaChatDto, AmaModelProvider, AmaResponseFormat } from './dto/ask-question.dto';
import { AmaResponseDto, AmaSourceDto } from './dto/ama-response.dto';
import { ClassificationSchemaService } from '../classification-schema/classification-schema.service';
import { DocumentService } from '../document/document.service';
import axios, { AxiosInstance } from 'axios';
import { Observable } from 'rxjs';

@Injectable()
export class AmaService {
  private readonly logger = new Logger(AmaService.name);
  private readonly pocApiClient: AxiosInstance;
  private readonly pocBaseUrl: string;
  private readonly pocPassword: string;

  constructor(
    private readonly configService: ConfigService,
    private readonly classificationSchemaService: ClassificationSchemaService,
    private readonly documentService: DocumentService,
  ) {
    this.pocBaseUrl = this.configService.get<string>('AMA_POC_URL', 'http://localhost:8502');
    this.pocPassword = this.configService.get<string>('AMA_POC_PASSWORD', 'cmrs2024');
    
    this.pocApiClient = axios.create({
      baseURL: this.pocBaseUrl,
      timeout: 120000, // 2 minutes timeout for LLM processing
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.pocPassword}`,
      },
    });
  }

  async askQuestion(
    tenantId: string,
    userId: string,
    askQuestionDto: AskQuestionDto,
  ): Promise<AmaResponseDto> {
    try {
      const startTime = Date.now();
      
      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        askQuestionDto.classificationSchemaIds,
        askQuestionDto.documentIds,
        askQuestionDto.context,
      );

      // Prepare request for cmrs-poc
      const pocRequest = {
        question: askQuestionDto.question,
        model: askQuestionDto.model || AmaModelProvider.GEMINI,
        responseFormat: askQuestionDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(`Sending request to cmrs-poc: ${JSON.stringify(pocRequest)}`);

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post('/api/ask', pocRequest);

      const processingTime = Date.now() - startTime;

      return {
        success: true,
        data: response.data.answer,
        model: askQuestionDto.model,
        responseFormat: askQuestionDto.responseFormat,
        processingTime,
        sources: this.mapSources(response.data.sources),
        thinking: response.data.thinking,
      };
    } catch (error: any) {
      this.logger.error(`Error in askQuestion: ${error.message}`, error.stack);
      
      if (error.response?.status === 401) {
        throw new BadRequestException('Authentication failed with AMA service');
      }
      
      if (error.response?.status === 400) {
        throw new BadRequestException(error.response.data?.error || 'Invalid request to AMA service');
      }

      return {
        success: false,
        error: error.message || 'An error occurred while processing your question',
        model: askQuestionDto.model,
        responseFormat: askQuestionDto.responseFormat,
      };
    }
  }

  async chat(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
  ): Promise<AmaResponseDto> {
    try {
      const startTime = Date.now();
      
      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare request for cmrs-poc
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(`Sending chat request to cmrs-poc: ${JSON.stringify(pocRequest)}`);

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post('/api/chat', pocRequest);

      const processingTime = Date.now() - startTime;

      return {
        success: true,
        data: response.data.answer,
        model: amaChatDto.model,
        responseFormat: amaChatDto.responseFormat,
        processingTime,
        sources: this.mapSources(response.data.sources),
        thinking: response.data.thinking,
      };
    } catch (error: any) {
      this.logger.error(`Error in chat: ${error.message}`, error.stack);
      
      return {
        success: false,
        error: error.message || 'An error occurred while processing your chat',
        model: amaChatDto.model,
        responseFormat: amaChatDto.responseFormat,
      };
    }
  }

  private async buildContext(
    tenantId: string,
    classificationSchemaIds?: string[],
    documentIds?: string[],
    additionalContext?: Record<string, any>,
  ): Promise<Record<string, any>> {
    const context: Record<string, any> = {
      tenantId,
      ...additionalContext,
    };

    // Add classification schema context
    if (classificationSchemaIds && classificationSchemaIds.length > 0) {
      try {
        const schemas = await Promise.all(
          classificationSchemaIds.map(id => 
            this.classificationSchemaService.getClassificationSchemaById(id)
          )
        );
        context.classificationSchemas = schemas.filter(Boolean);
      } catch (error: any) {
        this.logger.warn(`Failed to fetch classification schemas: ${error.message}`);
      }
    }

    // Add document context
    if (documentIds && documentIds.length > 0) {
      try {
        const documents = await Promise.all(
          documentIds.map(id => 
            this.documentService.getDocument(id)
          )
        );
        context.documents = documents.filter(Boolean);
      } catch (error: any) {
        this.logger.warn(`Failed to fetch documents: ${error.message}`);
      }
    }

    return context;
  }

  private mapSources(sources: any[]): AmaSourceDto[] {
    if (!sources || !Array.isArray(sources)) {
      return [];
    }

    return sources.map(source => ({
      uid: source.uid || source.id,
      text: source.text || source.content,
      metadata: source.metadata || {},
      documentId: source.documentId,
      classificationSchemaId: source.classificationSchemaId,
    }));
  }

  chatStream(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
  ): Observable<any> {
    return new Observable((observer) => {
      this.processChatStream(tenantId, userId, amaChatDto, observer);
    });
  }

  private async processChatStream(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
    observer: any,
  ) {
    try {
      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare request for cmrs-poc
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(`Sending streaming chat request to cmrs-poc: ${JSON.stringify(pocRequest)}`);

      // Make streaming request to cmrs-poc API
      const response = await this.pocApiClient.post('/api/chat/stream', pocRequest, {
        responseType: 'stream',
      });

      response.data.on('data', (chunk: Buffer) => {
        const lines = chunk.toString().split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              observer.next({ data });
            } catch (error) {
              this.logger.warn(`Failed to parse streaming data: ${error.message}`);
            }
          }
        }
      });

      response.data.on('end', () => {
        observer.complete();
      });

      response.data.on('error', (error: any) => {
        this.logger.error(`Streaming error: ${error.message}`);
        observer.error(error);
      });

    } catch (error: any) {
      this.logger.error(`Error in chatStream: ${error.message}`, error.stack);
      observer.error(error);
    }
  }

  async getAvailableModels(): Promise<string[]> {
    return Object.values(AmaModelProvider);
  }

  async getResponseFormats(): Promise<string[]> {
    return Object.values(AmaResponseFormat);
  }

  async getAvailableDatasets(): Promise<string[]> {
    try {
      // Make request to cmrs-poc API to get available datasets
      const response = await this.pocApiClient.get('/api/datasets');
      return response.data.datasets || [];
    } catch (error: any) {
      this.logger.error(`Error fetching datasets: ${error.message}`, error.stack);
      // Return fallback datasets if API call fails
      return [
        '2025-06-25 Data (SC)',
        '2025-06-25 Data (HSBC)',
        '2025-06-25 Data (BOC)',
        '2025-06-25 Data (BAE)',
        '2025-06-25 Data (DBS)',
        '2025-06-25 Data (Citi)'
      ];
    }
  }
}