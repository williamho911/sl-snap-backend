import axios, { AxiosInstance } from 'axios';
import { Injectable, Logger } from '@nestjs/common';
import FormData from 'form-data';

export interface ClassificationJobPayload {
  s3_file_key: string;
  dataset_name: string;
  sentiment_prompt: string;
  category_prompt: string;
  product_prompt: string;
  batch_size?: number;
  process_all_batches?: boolean;
  save_to_database?: boolean;
  column_mapping?: Record<string, string | null>;
  tenant_slug: string;
  tenant_id?: string;
  subscription_id?: string;
  model_name?: string;
  sentiment_options?: string[];
  category_options?: string[];
  product_options?: string[];
  target_dataset_id?: string;
}

export interface ClassificationJobResponse {
  job_id?: string;
  task_id?: string;
  status?: string;
  message?: string;
  [key: string]: any;
}

export interface JobResultsResponse {
  job_id?: string;
  task_id?: string;
  status?: string;
  progress?: number;
  result?: any;
  error?: string;
  created_at?: string;
  updated_at?: string;
  completed_at?: string;
  [key: string]: any;
}

export interface JobStatusResponse {
  job_id?: string;
  task_id?: string;
  status?: string;
  progress?: number;
  created_at?: string;
  updated_at?: string;
  completed_at?: string;
  error?: string;
  detail?: string;
  [key: string]: any;
}

// Column Mapping Types
export interface PreviewMappingRequest {
  s3_key: string;
  preview_rows?: number;
  document_id: string;
}

export interface AutoMapping {
  source_column: string | null;
  confidence: number;
  match_reason: string;
}

export interface FieldInfo {
  name: string;
  description: string;
  required: boolean;
}

export interface PreviewMappingResponse {
  success: boolean;
  file_info: {
    filename: string;
    total_rows: number;
    total_columns: number;
    file_size?: number;
  };
  source_columns: string[];
  preview_data: Record<string, any>[];
  auto_mappings: Record<string, AutoMapping>;
  required_fields: FieldInfo[];
  optional_fields: FieldInfo[];
  validation_warnings: string[];
}

export interface ConfirmMappingRequest {
  document_id: string;
  s3_key: string;
  filename?: string;
  column_mapping: Record<string, string | null>;
  created_by?: string;
}

export interface ValidationResult {
  is_valid: boolean;
  required_fields_mapped: string[];
  missing_required: string[];
  warnings: string[];
}

export interface ConfirmMappingResponse {
  success: boolean;
  validation: ValidationResult;
  mapping_id?: string;
  can_proceed_to_classifier: boolean;
  message: string;
}

export interface GetMappingResponse {
  success: boolean;
  mapping?: Record<string, any>;
  message: string;
}

@Injectable()
export class ClassifierService {
  private readonly logger = new Logger(ClassifierService.name);
  private readonly httpClient: AxiosInstance;
  private readonly classifierBaseUrl: string;

  constructor() {
    // Get classifier service URL from environment variable
    this.classifierBaseUrl =
      process.env.CLASSIFIER_API_URL || 'http://localhost:8000';

    this.httpClient = axios.create({
      baseURL: this.classifierBaseUrl,
      timeout: 30000, // 30 second timeout
    });

    this.logger.log(
      `Classifier service initialized with base URL: ${this.classifierBaseUrl}`,
    );
  }

  async queueS3Classification(
    payload: ClassificationJobPayload,
  ): Promise<ClassificationJobResponse> {
    try {
      this.logger.log('🔄 Queuing S3 classification job...');
      this.logger.log(
        `📊 Payload: s3_file_key=${payload.s3_file_key}, batch_size=${payload.batch_size || 250}`,
      );

      // Create form data as required by the FastAPI endpoint
      const formData = new FormData();

      // Required field
      formData.append('s3_file_key', payload.s3_file_key);

      // Classification prompts (required — from user-defined classifier template)
      formData.append('sentiment_prompt', payload.sentiment_prompt);
      formData.append('category_prompt', payload.category_prompt);
      formData.append('product_prompt', payload.product_prompt);

      // Optional configuration parameters with defaults
      formData.append('batch_size', String(payload.batch_size || 250));
      formData.append(
        'process_all_batches',
        String(payload.process_all_batches !== false),
      );
      formData.append(
        'save_to_database',
        String(payload.save_to_database !== false),
      );
      formData.append(
        'dataset_name',
        payload.dataset_name
      )

      // Optional column_mapping as JSON string
      if (payload.column_mapping) {
        formData.append('column_mapping', JSON.stringify(payload.column_mapping));
        this.logger.log(`📄 Column mapping: ${JSON.stringify(payload.column_mapping)}`);
      }

      // Optional model name for LLM selection
      if (payload.model_name) {
        formData.append('model_name', payload.model_name);
      }

      // Tenant slug for OpenSearch indexing (required)
      formData.append('tenant_slug', payload.tenant_slug);

      // Tenant and subscription IDs for token deduction
      if (payload.tenant_id) {
        formData.append('tenant_id', payload.tenant_id);
      }
      if (payload.subscription_id) {
        formData.append('subscription_id', payload.subscription_id);
      }

      // Template config names for filter options
      if (payload.sentiment_options) {
        formData.append('sentiment_options', JSON.stringify(payload.sentiment_options));
      }
      if (payload.category_options) {
        formData.append('category_options', JSON.stringify(payload.category_options));
      }
      if (payload.product_options) {
        formData.append('product_options', JSON.stringify(payload.product_options));
      }

      // Optional target dataset ID for append mode
      if (payload.target_dataset_id) {
        formData.append('target_dataset_id', payload.target_dataset_id);
      }

      // Make the request to classifier service (resilient two-phase pipeline)
      const response = await this.httpClient.post(
        '/classifier/v1/classification/queue-pipeline',
        formData,
        {
          headers: {
            ...formData.getHeaders(),
          },
        },
      );

      this.logger.log('✅ Classification job queued successfully');
      this.logger.log(`📤 Response: ${JSON.stringify(response.data)}`);

      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to queue classification job:', error);

      if (error?.response) {
        // The request was made and the server responded with a status code
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        this.logger.error('Response data:', error.response.data);
        throw new Error(
          `Classifier service error: ${error.response.status} - ${error.response.data?.message || error.response.statusText}`,
        );
      } else if (error?.request) {
        // The request was made but no response was received
        this.logger.error('No response received from classifier service');
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        // Something happened in setting up the request
        this.logger.error('Request setup error:', error?.message);
        throw new Error(
          `Classifier service request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async getJobStatus(jobId: string): Promise<JobStatusResponse> {
    try {
      this.logger.log(`📊 Fetching job status for job ID: ${jobId}`);

      // Try to get job status first - this should work for all job states
      const response = await this.httpClient.get(
        `/classifier/v1/classification/job-status/${jobId}`,
      );

      this.logger.log('✅ Job status retrieved successfully');
      this.logger.log(`📊 Job status: ${response.data.status}`);

      return response.data;
    } catch (error: any) {
      this.logger.error(`❌ Failed to get job status for ${jobId}:`, error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        this.logger.error('Response data:', error.response.data);
        throw new Error(
          `Job status error: ${error.response.status} - ${error.response.data?.detail || error.response.data?.message || error.response.statusText}`,
        );
      } else if (error?.request) {
        this.logger.error('No response received from classifier service');
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        this.logger.error('Request setup error:', error?.message);
        throw new Error(
          `Job status request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async getJobResults(jobId: string): Promise<JobResultsResponse> {
    try {
      this.logger.log(`🔍 Fetching job results for job ID: ${jobId}`);

      // First, try to get the job status
      const statusResponse = await this.getJobStatus(jobId);

      // If job is not completed, return status information without trying to get results
      if (
        statusResponse.status &&
        !['COMPLETED', 'SUCCESS', 'FINISHED'].includes(
          statusResponse.status.toUpperCase(),
        )
      ) {
        this.logger.log(
          `📊 Job is not completed (status: ${statusResponse.status}), returning status info`,
        );
        return {
          ...statusResponse,
          result: null, // No results available yet
        };
      }

      // If job is completed, try to get the full results
      try {
        const response = await this.httpClient.get(
          `/classifier/v1/classification/job-results/${jobId}`,
        );

        this.logger.log('✅ Job results retrieved successfully');
        return response.data;
      } catch (resultsError: any) {
        // If results endpoint fails, fall back to status information
        this.logger.warn(
          'Failed to get results, falling back to status info:',
          resultsError?.response?.data?.detail,
        );
        return {
          ...statusResponse,
          result: null,
          error:
            resultsError?.response?.data?.detail ||
            'Failed to retrieve results',
        };
      }
    } catch (error: any) {
      this.logger.error(
        `❌ Failed to get job information for ${jobId}:`,
        error,
      );

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        this.logger.error('Response data:', error.response.data);
        throw new Error(
          `Job information error: ${error.response.status} - ${error.response.data?.detail || error.response.data?.message || error.response.statusText}`,
        );
      } else if (error?.request) {
        this.logger.error('No response received from classifier service');
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        this.logger.error('Request setup error:', error?.message);
        throw new Error(
          `Job information request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async cancelJob(jobId: string): Promise<{ cancelled: boolean; message: string }> {
    try {
      this.logger.log(`Cancelling classification job: ${jobId}`);

      const response = await this.httpClient.delete(
        `/classifier/v1/classification/job/${jobId}`,
      );

      this.logger.log(`Job cancellation response: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`❌ Failed to cancel job ${jobId}:`, error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        this.logger.error('Response data:', error.response.data);
        throw new Error(
          `Cancel job error: ${error.response.status} - ${error.response.data?.detail || error.response.data?.message || error.response.statusText}`,
        );
      } else if (error?.request) {
        this.logger.error('No response received from classifier service');
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        this.logger.error('Request setup error:', error?.message);
        throw new Error(
          `Cancel job request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  // ============================================================================
  // PIPELINE PAUSE / RESUME
  // ============================================================================

  async pauseJob(jobId: string): Promise<{ job_id: string; status: string; message: string }> {
    try {
      this.logger.log(`⏸️ Pausing pipeline job: ${jobId}`);
      const response = await this.httpClient.post(
        `/classifier/v1/classification/job/${jobId}/pause`,
      );
      this.logger.log(`✅ Pause response: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`❌ Failed to pause job ${jobId}:`, error);
      if (error?.response) {
        throw new Error(
          `Pause job error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      }
      throw new Error(`Pause job error: ${error?.message || 'Unknown error'}`);
    }
  }

  async resumeJob(jobId: string): Promise<{ job_id: string; status: string; message: string }> {
    try {
      this.logger.log(`▶️ Resuming pipeline job: ${jobId}`);
      const response = await this.httpClient.post(
        `/classifier/v1/classification/job/${jobId}/resume`,
      );
      this.logger.log(`✅ Resume response: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`❌ Failed to resume job ${jobId}:`, error);
      if (error?.response) {
        throw new Error(
          `Resume job error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      }
      throw new Error(`Resume job error: ${error?.message || 'Unknown error'}`);
    }
  }

  async retryJob(jobId: string): Promise<{ job_id: string; status: string; message: string }> {
    try {
      this.logger.log(`🔄 Retrying failed pipeline job: ${jobId}`);
      const response = await this.httpClient.post(
        `/classifier/v1/classification/job/${jobId}/retry`,
      );
      this.logger.log(`✅ Retry response: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error: any) {
      this.logger.error(`❌ Failed to retry job ${jobId}:`, error);
      if (error?.response) {
        throw new Error(
          `Retry job error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      }
      throw new Error(`Retry job error: ${error?.message || 'Unknown error'}`);
    }
  }

  // ============================================================================
  // COLUMN MAPPING METHODS
  // ============================================================================

  async getPreviewMapping(
    payload: PreviewMappingRequest,
  ): Promise<PreviewMappingResponse> {
    try {
      this.logger.log('🔄 Fetching preview mapping for file...');
      this.logger.log(`📊 Payload: s3_key=${payload.s3_key}, document_id=${payload.document_id}`);

      const response = await this.httpClient.post(
        '/classifier/v1/column-mapping/preview-mapping',
        payload,
      );

      this.logger.log('✅ Preview mapping retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get preview mapping:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        this.logger.error('Response data:', error.response.data);
        throw new Error(
          `Preview mapping error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        this.logger.error('No response received from classifier service');
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        this.logger.error('Request setup error:', error?.message);
        throw new Error(
          `Preview mapping request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async confirmColumnMapping(
    payload: ConfirmMappingRequest,
  ): Promise<ConfirmMappingResponse> {
    try {
      this.logger.log('🔄 Confirming column mapping...');
      this.logger.log(`📊 Payload: document_id=${payload.document_id}, s3_key=${payload.s3_key}`);

      const response = await this.httpClient.post(
        '/classifier/v1/column-mapping/confirm-mapping',
        payload,
      );

      this.logger.log('✅ Column mapping confirmed successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to confirm column mapping:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        this.logger.error('Response data:', error.response.data);
        throw new Error(
          `Confirm mapping error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        this.logger.error('No response received from classifier service');
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        this.logger.error('Request setup error:', error?.message);
        throw new Error(
          `Confirm mapping request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async getColumnMapping(documentId: string): Promise<GetMappingResponse> {
    try {
      this.logger.log(`🔍 Fetching column mapping for document: ${documentId}`);

      const response = await this.httpClient.get(
        `/classifier/v1/column-mapping/mapping/${documentId}`,
      );

      this.logger.log('✅ Column mapping retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get column mapping:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        throw new Error(
          `Get mapping error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Get mapping request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async deleteColumnMapping(
    documentId: string,
  ): Promise<{ success: boolean; deleted_count: number; message: string }> {
    try {
      this.logger.log(`🗑️ Deleting column mapping for document: ${documentId}`);

      const response = await this.httpClient.delete(
        `/classifier/v1/column-mapping/mapping/${documentId}`,
      );

      this.logger.log('✅ Column mapping deleted successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to delete column mapping:', error);

      if (error?.response) {
        throw new Error(
          `Delete mapping error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Delete mapping request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async getFieldInfo(): Promise<{
    required_fields: FieldInfo[];
    optional_fields: FieldInfo[];
  }> {
    try {
      this.logger.log('📋 Fetching field info...');

      const response = await this.httpClient.get(
        '/classifier/v1/column-mapping/field-info',
      );

      this.logger.log('✅ Field info retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get field info:', error);

      if (error?.response) {
        throw new Error(
          `Field info error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Field info request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async getInvalidRecords(
    datasetName: string,
    limit: number = 100,
    offset: number = 0,
  ): Promise<{
    success: boolean;
    dataset_name: string;
    dataset_id: string;
    records: any[];
    total: number;
    limit: number;
    offset: number;
    has_more: boolean;
  }> {
    try {
      this.logger.log(`🔍 Fetching invalid records for dataset: ${datasetName}`);

      const response = await this.httpClient.get(
        `/classifier/v1/classification/invalid-records/${encodeURIComponent(datasetName)}`,
        {
          params: { limit, offset },
        },
      );

      this.logger.log('✅ Invalid records retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get invalid records:', error);

      if (error?.response) {
        throw new Error(
          `Invalid records error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Invalid records request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  // ============================================================================
  // DATASET DELETE
  // ============================================================================

  async deleteDataset(
    datasetIdentifier: string,
    tenantSlug: string,
  ): Promise<{
    deleted: boolean;
    dataset_name: string;
    comments_deleted: number;
    opensearch_deleted: number;
  }> {
    try {
      this.logger.log(
        `🗑️ Deleting dataset '${datasetIdentifier}' for tenant '${tenantSlug}'`,
      );

      const response = await this.httpClient.delete(
        `/classifier/v1/datasets/${encodeURIComponent(datasetIdentifier)}`,
        {
          headers: {
            'X-Tenant-Slug': tenantSlug,
          },
        },
      );

      this.logger.log('✅ Dataset deleted successfully from classifier');
      return response.data;
    } catch (error: any) {
      // 404 = dataset doesn't exist in classifier, nothing to clean up
      if (error?.response?.status === 404) {
        this.logger.log(
          `Dataset '${datasetIdentifier}' not found in classifier (already deleted or never classified)`,
        );
        return {
          deleted: true,
          dataset_name: datasetIdentifier,
          comments_deleted: 0,
          opensearch_deleted: 0,
        };
      }

      this.logger.error('❌ Failed to delete dataset from classifier:', error);

      if (error?.response) {
        throw new Error(
          `Delete dataset error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Delete dataset request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  // ============================================================================
  // DATASET METHODS (Charts, Filters, UID Lookup)
  // ============================================================================

  async getDatasetCharts(dataset: string, filters?: any, tenantSlug?: string): Promise<any> {
    try {
      this.logger.log(`📊 Fetching dataset charts for tenant: ${tenantSlug || 'default'}, dataset: ${dataset}`);

      const defaultFilters = {
        timeRange: 'all-time',
        startDate: null,
        endDate: null,
        sentiments: [],
        categories: [],
        products: [],
        brands: [],
        datasets: [],
        responseFormat: 'json',
        maxSpamScore: null,
      };

      const requestPayload = {
        dataset: dataset,
        filters: {
          ...defaultFilters,
          ...(filters || {}),
        },
      };

      this.logger.debug(`📊 Request payload: ${JSON.stringify(requestPayload)}`);

      const response = await this.httpClient.post(
        '/classifier/v1/datasets/charts',
        requestPayload,
        {
          headers: {
            'X-Tenant-Slug': tenantSlug || 'cmrs',
          },
        },
      );

      this.logger.log('✅ Dataset charts retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get dataset charts:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        throw new Error(
          `Dataset charts error: ${error.response.status} - ${error.response.data?.error || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Dataset charts request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async lookupUIDs(uids: string[], dataset: string): Promise<any> {
    try {
      this.logger.log(`🔍 Looking up ${uids.length} UIDs for dataset: ${dataset}`);

      const requestPayload = {
        uids: uids,
        dataset: dataset,
      };

      const response = await this.httpClient.post(
        '/classifier/v1/ama/lookup-uids',
        requestPayload,
      );

      this.logger.log('✅ UID lookup completed successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to lookup UIDs:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        throw new Error(
          `UID lookup error: ${error.response.status} - ${error.response.data?.error || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `UID lookup request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async getDatasetFilters(datasetName: string): Promise<any> {
    try {
      this.logger.log(`📋 Fetching filter options for dataset: ${datasetName}`);

      const response = await this.httpClient.get(
        '/classifier/v1/datasets/filters',
      );

      this.logger.log('✅ Dataset filters retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get dataset filters:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        throw new Error(
          `Dataset filters error: ${error.response.status} - ${error.response.data?.error || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Dataset filters request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  /**
   * Get filter options with optional dataset scoping.
   * When datasets are provided, returns filter options (categories, products, brands, etc.)
   * scoped to only those datasets.
   */
  async getDatasetFiltersScoped(datasets?: string[], tenantSlug?: string): Promise<any> {
    try {
      this.logger.log(`📋 Fetching scoped filter options for tenant: ${tenantSlug || 'default'}, datasets: ${datasets?.join(', ') || 'all'}`);

      // Build query params
      const params = new URLSearchParams();
      if (datasets && datasets.length > 0) {
        datasets.forEach(ds => params.append('datasets', ds));
      }

      const url = `/classifier/v1/datasets/filters${params.toString() ? '?' + params.toString() : ''}`;
      const response = await this.httpClient.get(url, {
        headers: {
          'X-Tenant-Slug': tenantSlug || 'cmrs',
        },
      });

      this.logger.log('✅ Scoped dataset filters retrieved successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to get scoped dataset filters:', error);

      if (error?.response) {
        this.logger.error(
          `HTTP ${error.response.status}: ${error.response.statusText}`,
        );
        throw new Error(
          `Dataset filters error: ${error.response.status} - ${error.response.data?.error || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `Dataset filters request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }

  async listDatasets(search?: string): Promise<Array<{ id: string; name: string; identifier: string }>> {
    try {
      this.logger.log(`📋 Listing datasets${search ? ` (search: ${search})` : ''}`);

      const params = search ? `?search=${encodeURIComponent(search)}` : '';
      const response = await this.httpClient.get(
        `/classifier/v1/datasets/list${params}`,
      );

      this.logger.log('✅ Datasets listed successfully');
      return response.data;
    } catch (error: any) {
      this.logger.error('❌ Failed to list datasets:', error);

      if (error?.response) {
        throw new Error(
          `List datasets error: ${error.response.status} - ${error.response.data?.detail || error.response.statusText}`,
        );
      } else if (error?.request) {
        throw new Error(
          'Classifier service unavailable - no response received',
        );
      } else {
        throw new Error(
          `List datasets request error: ${error?.message || 'Unknown error'}`,
        );
      }
    }
  }
}
