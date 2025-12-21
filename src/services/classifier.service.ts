import axios, { AxiosInstance } from 'axios';
import { Injectable, Logger } from '@nestjs/common';
import FormData from 'form-data';

export interface ClassificationJobPayload {
  s3_file_key: string;
  dataset_name: string;
  sentiment_prompt?: string;
  category_prompt?: string;
  product_prompt?: string;
  batch_size?: number;
  process_all_batches?: boolean;
  save_to_database?: boolean;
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
        `📊 Payload: s3_file_key=${payload.s3_file_key}, batch_size=${payload.batch_size || 100}`,
      );

      // Create form data as required by the FastAPI endpoint
      const formData = new FormData();

      // Required field
      formData.append('s3_file_key', payload.s3_file_key);

      // Optional prompt fields
      if (payload.sentiment_prompt) {
        formData.append('sentiment_prompt', payload.sentiment_prompt);
        this.logger.log(
          `📝 Sentiment prompt length: ${payload.sentiment_prompt.length}`,
        );
      }
      if (payload.category_prompt) {
        formData.append('category_prompt', payload.category_prompt);
        this.logger.log(
          `📂 Category prompt length: ${payload.category_prompt.length}`,
        );
      }
      if (payload.product_prompt) {
        formData.append('product_prompt', payload.product_prompt);
        this.logger.log(
          `🏷️ Product prompt length: ${payload.product_prompt.length}`,
        );
      }

      // Optional configuration parameters with defaults
      formData.append('batch_size', String(payload.batch_size || 100));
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

      // Make the request to classifier service
      const response = await this.httpClient.post(
        '/classifier/v1/classification/queue-s3-classification',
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
}
