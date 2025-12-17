import {
  Injectable,
  Logger,
  BadRequestException,
  Optional,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  AskQuestionDto,
  AmaChatDto,
  AmaModelProvider,
  AmaResponseFormat,
} from './dto/ask-question.dto';
import { AmaResponseDto, AmaSourceDto } from './dto/ama-response.dto';
import { ClassificationSchemaService } from '../classification-schema/classification-schema.service';
// import { DocumentService } from '../document/document.service';
import axios, { AxiosInstance } from 'axios';
import { Observable } from 'rxjs';
import * as http from 'http';
import { URL } from 'url';

@Injectable()
export class AmaService {
  private readonly logger = new Logger(AmaService.name);
  private readonly pocApiClient: AxiosInstance;
  private readonly pocBaseUrl: string;
  private readonly pocPassword: string;

  constructor(
    private readonly configService: ConfigService,
    @Optional()
    private readonly classificationSchemaService: ClassificationSchemaService,
    // @Optional() private readonly documentService: DocumentService,
  ) {
    this.pocBaseUrl = this.configService.get<string>(
      'AMA_POC_URL',
      'http://localhost:80', // Use direct FastAPI server to avoid gateway timeout
    );
    this.pocPassword = this.configService.get<string>(
      'AMA_POC_PASSWORD',
      'cmrs2024',
    );

    this.pocApiClient = axios.create({
      baseURL: this.pocBaseUrl,
      timeout: 920000000, // 2 minutes timeout for LLM processing
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.pocPassword}`,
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
        model: askQuestionDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: askQuestionDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(
        `Sending request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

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
        throw new BadRequestException(
          error.response.data?.error || 'Invalid request to AMA service',
        );
      }

      return {
        success: false,
        error:
          error.message || 'An error occurred while processing your question',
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
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(
        `Sending chat request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post('/api/chat', pocRequest);

      const processingTime = Date.now() - startTime;

      console.log('ANSWER', response.data);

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

  async chatStreamlitCompatible(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
  ): Promise<any> {
    try {
      const startTime = Date.now();

      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare request for cmrs-poc compatible with the streamlit endpoint
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: {
          ...context,
          filters: amaChatDto.context?.filters || {
            dataset: amaChatDto.context?.filters?.dataset || '2025-03-24 Data', // Use available dataset
            categories: ['Customer Experience'],
            timeRange: 'all-time',
            sentiments: [],
          },
        },
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(
        `Sending streamlit compatible request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API streamlit compatible endpoint
      this.logger.log(
        `Making request to FastAPI server: ${this.pocBaseUrl}/api/chat-streamlit-compatible`,
      );
      const response = await this.pocApiClient.post(
        '/api/chat-streamlit-compatible',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;

      this.logger.debug(
        `Streamlit compatible request completed in ${processingTime}ms`,
      );

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error in chatStreamlitCompatible: ${error.message}`,
        error.stack,
      );

      // Check for specific timeout errors
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        this.logger.error(
          'Request timed out - FastAPI server may be overloaded',
        );
        throw new BadRequestException(
          'Request timed out. Please try again or use a smaller dataset.',
        );
      }

      if (error.response) {
        this.logger.error(
          `POC API Error Response: ${JSON.stringify(error.response.data)}`,
        );
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to process streamlit compatible chat: ${error.message}`,
      );
    }
  }

  async chatEnhanced(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
  ): Promise<any> {
    try {
      const startTime = Date.now();

      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare request for cmrs-poc enhanced endpoint
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        answerStyle: amaChatDto.answerStyle,
        maxWorkersKey: amaChatDto.maxWorkersKey,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(
        `Sending enhanced chat request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API enhanced endpoint
      this.logger.log(
        `Making request to FastAPI server: ${this.pocBaseUrl}/api/chat-enhanced`,
      );
      const response = await this.pocApiClient.post(
        '/api/chat-enhanced',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;

      this.logger.debug(
        `Enhanced chat request completed in ${processingTime}ms`,
      );

      return response.data;
    } catch (error: any) {
      this.logger.error(`Error in chatEnhanced: ${error.message}`, error.stack);

      // Check for specific timeout errors
      if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
        this.logger.error(
          'Enhanced chat request timed out - FastAPI server may be overloaded',
        );
        throw new BadRequestException(
          'Request timed out. Please try again or use a smaller dataset.',
        );
      }

      if (error.response) {
        this.logger.error(
          `POC API Error Response: ${JSON.stringify(error.response.data)}`,
        );
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to process enhanced chat: ${error.message}`,
      );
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

    this.logger.warn(`${documentIds}`);
    // Add classification schema context
    if (classificationSchemaIds && classificationSchemaIds.length > 0) {
      try {
        if (this.classificationSchemaService) {
          const schemas = await Promise.all(
            classificationSchemaIds.map((id) =>
              this.classificationSchemaService.getClassificationSchemaById(id),
            ),
          );
          context.classificationSchemas = schemas.filter(Boolean);
        } else {
          this.logger.warn(
            'ClassificationSchemaService not available, skipping schema context',
          );
        }
      } catch (error: any) {
        this.logger.warn(
          `Failed to fetch classification schemas: ${error.message}`,
        );
      }
    }

    // Add document context
    // if (documentIds && documentIds.length > 0) {
    //   try {
    //     if (this.documentService) {
    //       const documents = await Promise.all(
    //         documentIds.map((id) => this.documentService.getDocument(id)),
    //       );
    //       context.documents = documents.filter(Boolean);
    //     } else {
    //       this.logger.warn('DocumentService not available, skipping document context');
    //     }
    //   } catch (error: any) {
    //     this.logger.warn(`Failed to fetch documents: ${error.message}`);
    //   }
    // }

    return context;
  }

  private mapSources(sources: any[]): AmaSourceDto[] {
    if (!sources || !Array.isArray(sources)) {
      return [];
    }

    return sources.map((source) => ({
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
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(
        `Sending streaming chat request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make streaming request to cmrs-poc API
      const response = await this.pocApiClient.post(
        '/api/chat/stream',
        pocRequest,
        {
          responseType: 'stream',
        },
      );

      response.data.on('data', (chunk: Buffer) => {
        const lines = chunk.toString().split('\n');
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.substring(6));
              observer.next({ data });
            } catch (error: any) {
              this.logger.warn(
                `Failed to parse streaming data: ${error?.message}`,
              );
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
      this.logger.error(
        `Error fetching datasets: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  async getThinking(tenantId: string, amaChatDto: AmaChatDto): Promise<any> {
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
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
      };

      this.logger.debug(
        `Sending thinking request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post('/thinking', pocRequest);

      const processingTime = Date.now() - startTime;
      this.logger.debug(`Thinking request completed in ${processingTime}ms`);

      return response.data;
    } catch (error: any) {
      this.logger.error(`Error in getThinking: ${error.message}`, error.stack);

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(`Failed to get thinking: ${error.message}`);
    }
  }

  async generateSummary(
    answersData: string,
    originalQuery: string,
    model: string,
  ): Promise<any> {
    try {
      const startTime = Date.now();

      // Prepare request for cmrs-poc
      const pocRequest = {
        answers_data: answersData,
        original_query: originalQuery,
        model: model,
      };

      this.logger.debug(
        `Sending summary generation request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post(
        '/api/generate-summary',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(`Summary generation completed in ${processingTime}ms`);

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error in generateSummary: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to generate summary: ${error.message}`,
      );
    }
  }

  async generateStructuredText(
    header: string,
    footer: string,
    answersData: string,
    model: string,
  ): Promise<any> {
    try {
      const startTime = Date.now();

      // Prepare request for cmrs-poc
      const pocRequest = {
        header: header,
        footer: footer,
        answers_data: answersData,
        model: model,
      };

      this.logger.debug(
        `Sending structured text generation request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post(
        '/api/generate-structured-text',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(
        `Structured text generation completed in ${processingTime}ms`,
      );

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error in generateStructuredText: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to generate structured text: ${error.message}`,
      );
    }
  }

  async enhancedAnalysis(
    tenantId: string,
    amaChatDto: AmaChatDto,
  ): Promise<any> {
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
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: context,
      };

      this.logger.debug(
        `Sending enhanced analysis request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post(
        '/api/enhanced-analysis',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(`Enhanced analysis completed in ${processingTime}ms`);

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error in enhancedAnalysis: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to run enhanced analysis: ${error.message}`,
      );
    }
  }

  async getFilteredDataset(datasetName: string): Promise<any[]> {
    try {
      // Make request to cmrs-poc API to get filtered dataset
      const response = await this.pocApiClient.get(
        `/api/filtered-dataset/${encodeURIComponent(datasetName)}`,
      );
      return response.data.data || [];
    } catch (error: any) {
      this.logger.error(
        `Error fetching filtered dataset: ${error.message}`,
        error.stack,
      );
      return [];
    }
  }

  async getDatasetCharts(dataset: string, filters?: any): Promise<any> {
    try {
      const startTime = Date.now();

      // Prepare request for cmrs-poc with correct structure
      // The FastAPI endpoint now expects a DatasetChartsRequest body
      const defaultFilters = {
        timeRange: 'all-time',
        dateRange: undefined,
        sentiments: [],
        categories: [],
        products: [],
        brands: [],
        datasets: [],
        responseFormat: 'json',
        maxSpamScore: null,
      };

      const pocRequest = {
        dataset: dataset,
        filters: {
          ...defaultFilters,
          ...(filters || {}),
        },
      };

      this.logger.debug(
        `Sending dataset charts request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );
      console.log('🔗 Backend: Sending to POC:', JSON.stringify(pocRequest));

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post(
        '/api/dataset-charts',
        pocRequest,
      );

      console.log(
        '📥 Backend: Response from POC:',
        JSON.stringify(response.data),
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(
        `Dataset charts request completed in ${processingTime}ms`,
      );

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error getting dataset charts: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to get dataset charts: ${error.message}`,
      );
    }
  }

  async lookupUIDs(uids: string[], dataset: string): Promise<any> {
    try {
      const startTime = Date.now();

      // Prepare request for cmrs-poc
      const pocRequest = {
        uids: uids,
        dataset: dataset,
      };

      this.logger.debug(
        `Sending UID lookup request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.post(
        '/api/lookup-uids',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(`UID lookup request completed in ${processingTime}ms`);

      return response.data;
    } catch (error: any) {
      this.logger.error(`Error looking up UIDs: ${error.message}`, error.stack);

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(`Failed to lookup UIDs: ${error.message}`);
    }
  }

  async getDatasetFilters(datasetName: string): Promise<any> {
    try {
      const startTime = Date.now();

      this.logger.debug(`Fetching filter options for dataset: ${datasetName}`);

      // Make request to cmrs-poc API
      const response = await this.pocApiClient.get(
        `/datasets/${encodeURIComponent(datasetName)}/filters`,
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(
        `Dataset filters request completed in ${processingTime}ms`,
      );

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error fetching dataset filters: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to fetch dataset filters: ${error.message}`,
      );
    }
  }

  // NEW SSE METHOD - REPLACES OLD OBSERVABLE METHOD
  async streamThinkingTitles(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
    response: any,
  ) {
    try {
      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare request for cmrs-poc streaming thinking endpoint
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
        context: {
          ...context,
          filters: amaChatDto.context?.filters || {
            dataset: '2025-05-07 Data',
            timeRange: 'all-time',
            sentiments: ['positive', 'neutral', 'negative'],
            categories: [],
            products: [],
          },
        },
        tenantId: tenantId,
        userId: userId,
      };

      this.logger.debug(
        `Sending SSE streaming thinking request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      console.log(
        '🔄 NestJS: Making SSE request to FastAPI /api/thinking/stream using native HTTP',
      );

      // Use native Node.js HTTP client for proper SSE streaming
      const url = new URL('/api/thinking/stream', this.pocBaseUrl);
      const postData = JSON.stringify(pocRequest);

      const options = {
        hostname: url.hostname,
        port: url.port,
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
          Authorization: `Bearer ${this.pocPassword}`,
          Accept: 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
      };

      const req = http.request(options, (pocResponse) => {
        console.log(
          '🔄 NestJS: FastAPI response received, status:',
          pocResponse.statusCode,
        );
        console.log(
          '🔄 NestJS: FastAPI response headers:',
          pocResponse.headers,
        );

        // Forward each chunk directly to the client with immediate flushing
        pocResponse.on('data', (chunk: Buffer) => {
          const chunkStr = chunk.toString();
          console.log('🔄 NestJS: Received chunk from FastAPI:', chunkStr);

          // Forward the exact chunk from FastAPI to the client
          response.write(chunk);

          // Force immediate flush to prevent buffering
          if (response.flush && typeof response.flush === 'function') {
            response.flush();
          }
        });

        pocResponse.on('end', () => {
          console.log('🔄 NestJS: FastAPI stream ended');
          response.end();
        });

        pocResponse.on('error', (error: any) => {
          console.log('🔄 NestJS: FastAPI response error:', error.message);
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`,
          );
          response.end();
        });
      });

      req.on('error', (error: any) => {
        console.log('🔄 NestJS: HTTP request error:', error.message);
        this.logger.error(`SSE request error: ${error.message}`);

        // Handle socket hang up specifically
        if (
          error.code === 'ECONNRESET' ||
          error.message.includes('socket hang up')
        ) {
          console.log(
            '🔄 NestJS: Socket hang up detected - connection lost with FastAPI',
          );
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: 'Connection lost with AI service. Please try again.' })}\n\n`,
          );
        } else {
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`,
          );
        }
        response.end();
      });

      // Send the POST data
      req.write(postData);
      req.end();
    } catch (error: any) {
      this.logger.error(
        `Error in streamThinkingTitlesSSE: ${error.message}`,
        error.stack,
      );
      response.write(
        `data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`,
      );
      response.end();
    }
  }

  // private async processStreamingThinking(
  //   tenantId: string,
  //   userId: string,
  //   amaChatDto: AmaChatDto,
  //   observer: any,
  // ) {
  //   try {
  //     // Gather context from classification schemas and documents
  //     const context = await this.buildContext(
  //       tenantId,
  //       amaChatDto.classificationSchemaIds,
  //       amaChatDto.documentIds,
  //       amaChatDto.context,
  //     );

  //     // Prepare request for cmrs-poc streaming thinking endpoint
  //     const pocRequest = {
  //       question: amaChatDto.question,
  //       history: amaChatDto.history || [],
  //       model: amaChatDto.model || AmaModelProvider.GEMINI,
  //       responseFormat: amaChatDto.responseFormat || AmaResponseFormat.JSON,
  //       context: {
  //         ...context,
  //         filters: amaChatDto.context?.filters || {
  //           dataset: '2025-05-07 Data',
  //           timeRange: 'all-time',
  //           sentiments: ['positive', 'neutral', 'negative'],
  //           categories: [],
  //           products: [],
  //         },
  //       },
  //       tenantId: tenantId,
  //       userId: userId,
  //     };

  //     this.logger.debug(
  //       `Sending streaming thinking request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
  //     );

  //     // Make streaming request to cmrs-poc API
  //     const response = await this.pocApiClient.post(
  //       '/api/thinking/stream',
  //       pocRequest,
  //       {
  //         responseType: 'stream',
  //       },
  //     );

  //     response.data.on('data', (chunk: Buffer) => {
  //       const lines = chunk.toString().split('\n');
  //       for (const line of lines) {
  //         if (line.startsWith('data: ')) {
  //           try {
  //             const data = JSON.parse(line.substring(6));
  //             observer.next({ data });
  //           } catch (error: any) {
  //             this.logger.warn(
  //               `Failed to parse streaming thinking data: ${error?.message}`,
  //             );
  //           }
  //         }
  //       }
  //     });

  //     response.data.on('end', () => {
  //       observer.complete();
  //     });

  //     response.data.on('error', (error: any) => {
  //       this.logger.error(`Streaming thinking error: ${error.message}`);
  //       observer.error(error);
  //     });
  //   } catch (error: any) {
  //     this.logger.error(`Error in streamThinkingTitles: ${error.message}`, error.stack);
  //     observer.error(error);
  //   }
  // }

  // NEW STREAMLIT-STYLE SERVICE METHODS
  async chatStreamlitStyle(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
  ): Promise<any> {
    try {
      const startTime = Date.now();
      this.logger.debug(
        `Starting Streamlit-style chat for tenant: ${tenantId}`,
      );

      this.logger.warn(`${userId}`);
      // Gather context from classification schemas and documents
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare request for new cmrs-poc Streamlit-style endpoint
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        context: {
          ...context,
          filters: amaChatDto.context?.filters || {
            dataset: '2025-05-07 Data',
            timeRange: 'all-time',
            sentiments: ['positive', 'neutral', 'negative'],
            categories: [],
            products: [],
            brands: [],
          },
        },
        includeThinking: true,
        answerStyle: amaChatDto.context?.answerStyle || 'CMRS Guidelines',
        maxWorkersKey: amaChatDto.context?.maxWorkersKey || 'Default x10',
      };

      this.logger.debug(
        `Sending Streamlit-style request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Make request to new cmrs-poc Streamlit-style API
      const response = await this.pocApiClient.post(
        '/api/chat-streamlit-style',
        pocRequest,
      );

      const processingTime = Date.now() - startTime;
      this.logger.debug(
        `Streamlit-style chat completed in ${processingTime}ms`,
      );

      return response.data;
    } catch (error: any) {
      this.logger.error(
        `Error in chatStreamlitStyle: ${error.message}`,
        error.stack,
      );

      if (error.response) {
        throw new BadRequestException(
          `POC API Error: ${error.response.status} - ${error.response.data?.error || error.message}`,
        );
      }

      throw new BadRequestException(
        `Failed to process Streamlit-style chat: ${error.message}`,
      );
    }
  }

  async chatStreamlitStyleStream(
    tenantId: string,
    userId: string,
    amaChatDto: AmaChatDto,
    response: any,
  ): Promise<void> {
    try {
      this.logger.debug(
        `Starting Streamlit-style streaming for tenant: ${tenantId} ${userId}`,
      );

      // Gather context
      const context = await this.buildContext(
        tenantId,
        amaChatDto.classificationSchemaIds,
        amaChatDto.documentIds,
        amaChatDto.context,
      );

      // Prepare the request body
      const pocRequest = {
        question: amaChatDto.question,
        history: amaChatDto.history || [],
        model: amaChatDto.model || AmaModelProvider.GEMINI_25_PRO,
        context: {
          ...context,
          filters: amaChatDto.context?.filters || {
            dataset: '2025-05-07 Data',
            timeRange: 'all-time',
            sentiments: ['positive', 'neutral', 'negative'],
            categories: [],
            products: [],
            brands: [],
          },
        },
        includeThinking: true,
        answerStyle: amaChatDto.context?.answerStyle || 'CMRS Guidelines',
        maxWorkersKey: amaChatDto.context?.maxWorkersKey || 'Default x10',
      };

      const postData = JSON.stringify(pocRequest);

      this.logger.debug(
        `Sending Streamlit-style streaming request to cmrs-poc: ${JSON.stringify(pocRequest)}`,
      );

      // Create HTTP request to FastAPI server
      const url = new URL('/api/chat-streamlit-style/stream', this.pocBaseUrl);
      const options = {
        hostname: url.hostname,
        port: url.port || (url.protocol === 'https:' ? 443 : 80),
        path: url.pathname,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
          Authorization: `Bearer ${this.pocPassword}`,
        },
      };

      console.log(
        '🆕 NestJS: Making HTTP request to FastAPI Streamlit-style stream endpoint',
      );

      const req = http.request(options, (pocResponse) => {
        console.log(
          '🆕 NestJS: Connected to FastAPI stream, status:',
          pocResponse.statusCode,
        );

        if (pocResponse.statusCode !== 200) {
          console.log(
            '🆕 NestJS: Non-200 status from FastAPI:',
            pocResponse.statusCode,
          );
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: 'Server error' })}\n\n`,
          );
          response.end();
          return;
        }

        // Forward chunks directly from FastAPI to client
        pocResponse.on('data', (chunk: Buffer) => {
          const chunkStr = chunk.toString();
          console.log(
            '🆕 NestJS: Received Streamlit-style chunk from FastAPI:',
            chunkStr,
          );

          // Forward the exact chunk from FastAPI to the client
          response.write(chunk);

          // Force immediate flush to prevent buffering
          if (response.flush && typeof response.flush === 'function') {
            response.flush();
          }
        });

        pocResponse.on('end', () => {
          console.log('🆕 NestJS: FastAPI Streamlit-style stream ended');
          response.end();
        });

        pocResponse.on('error', (error: any) => {
          console.log(
            '🆕 NestJS: FastAPI Streamlit-style response error:',
            error.message,
          );
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`,
          );
          response.end();
        });
      });

      req.on('error', (error: any) => {
        console.log(
          '🆕 NestJS: Streamlit-style HTTP request error:',
          error.message,
        );
        this.logger.error(
          `Streamlit-style SSE request error: ${error.message}`,
        );

        if (
          error.code === 'ECONNRESET' ||
          error.message.includes('socket hang up')
        ) {
          console.log(
            '🆕 NestJS: Socket hang up detected - connection lost with FastAPI',
          );
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: 'Connection lost with AI service. Please try again.' })}\n\n`,
          );
        } else {
          response.write(
            `data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`,
          );
        }
        response.end();
      });

      // Send the POST data
      req.write(postData);
      req.end();
    } catch (error: any) {
      this.logger.error(
        `Error in chatStreamlitStyleStream: ${error.message}`,
        error.stack,
      );
      response.write(
        `data: ${JSON.stringify({ type: 'error', content: error.message })}\n\n`,
      );
      response.end();
    }
  }
}
