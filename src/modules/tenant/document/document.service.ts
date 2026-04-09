import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  Inject,
  Injectable,
  Logger,
  HttpException,
} from '@nestjs/common';
import { FileStorageService } from '../../../shared/services/file-storage.service';
import { ApiConfigService } from '../../../shared/services/api-config.service';
import sanitize from 'sanitize-filename';
import { v4 as uuidv4 } from 'uuid';
import { DataSource, In, Repository } from 'typeorm';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import {
  DocumentEntity,
  DocumentFieldEntity,
} from './entities/document.entity';
import { DocumentFieldMappingDto } from './dto/CreateDocumentFieldMapping.dto';
import {
  DocumentFieldValueEntity,
  DocumentStatusEnum,
} from './entities/documentField.entity';
import { DocumentClassifierEntity } from './entities/documentClassifier.entity';
import { DocumentActivityProducer } from '../../../queues/producers/documentActivity.producer';
import { ContextProvider } from '../../../providers/context.provider';
import { ClassifierService } from '../../../services/classifier.service';
import { ClassifierTemplateService } from './classifierTemplate.service';
import { MailerService } from '../../../shared/services/mailer.service';
import {
  EmailSubject,
  EmailTemplate,
} from '../../../email-templates/templates';
import { injectVariablesToHTMLTemplate } from '../../../shared/services/mailer.service';
import { User } from '../user/entities/user-otp.entity';
import { RoleName } from '../user/users.constant';

export type File = Express.Multer.File;
export const fileNameRegex = /\.(?=[^.]*$)/;
export const sanitizeFileName = (fileName: string) => {
  const [name = '', extension] = fileName.split(fileNameRegex);

  const alphanumeric = name.replace(/[^a-zA-Z0-9ก-๙_]/g, '-');

  return `${alphanumeric ? `${sanitize(alphanumeric)}` : ''}${
    extension ? `.${extension}` : ''
  }`;
};

export const hashFileName = (fileName: string, includeHash = true) => {
  const [name, extension] = sanitizeFileName(fileName).split(fileNameRegex);

  if (!includeHash) return `${name || ''}${extension ? `.${extension}` : ''}`;

  const hash = uuidv4();
  return `${name ? `${name}-` : ''}${hash}${extension ? `.${extension}` : ''}`;
};

export const getMimeTypeFileExtension = (mimeType: string): string => {
  const mimeToExtension: Record<string, string> = {
    // Microsoft Office formats
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
    'application/vnd.ms-excel': 'xls',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
      'docx',
    'application/msword': 'doc',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation':
      'pptx',
    'application/vnd.ms-powerpoint': 'ppt',

    // CSV and text formats
    'text/csv': 'csv',
    'text/plain': 'txt',
    'text/html': 'html',
    'text/xml': 'xml',

    // PDF
    'application/pdf': 'pdf',

    // Images
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/gif': 'gif',
    'image/svg+xml': 'svg',
    'image/webp': 'webp',

    // Archives
    'application/zip': 'zip',
    'application/x-rar-compressed': 'rar',
    'application/x-7z-compressed': '7z',

    // JSON and JavaScript
    'application/json': 'json',
    'text/javascript': 'js',
    'application/javascript': 'js',

    // Other common formats
    'application/rtf': 'rtf',
    'application/xml': 'xml',
  };

  return mimeToExtension[mimeType] || 'file';
};

@Injectable()
export class DocumentService {
  private logger = new Logger(DocumentService.name);

  private readonly connection: DataSource;
  private readonly documentRepository: Repository<DocumentEntity>;
  private readonly documentFieldRepository: Repository<DocumentFieldEntity>;
  private readonly documentFieldValueRepository: Repository<DocumentFieldValueEntity>;
  private readonly documentClassifierRepository: Repository<DocumentClassifierEntity>;
  private readonly userRepository: Repository<User>;
  private readonly bucketName: string;
  private readonly uploadPrivatePath: string;
  private readonly kmsKeyId: string;

  constructor(
    @Inject(CONNECTION) connection: DataSource,
    private fileStorage: FileStorageService,
    private config: ApiConfigService,
    private documentActivityProducer: DocumentActivityProducer,
    private classifierService: ClassifierService,
    private classifierTemplateService: ClassifierTemplateService,
    private mailerService: MailerService,
  ) {
    this.connection = connection;
    this.documentRepository = connection.getRepository(DocumentEntity);
    this.documentFieldRepository =
      connection.getRepository(DocumentFieldEntity);
    this.documentFieldValueRepository = connection.getRepository(
      DocumentFieldValueEntity,
    );
    this.documentClassifierRepository = connection.getRepository(
      DocumentClassifierEntity,
    );
    this.userRepository = connection.getRepository(User);
    this.bucketName = this.config.awsS3Config.bucketName;
    this.uploadPrivatePath = 'uploads';
    // this.uploadPrivatePath = config.getConfig().aws.s3.uploadPrivatePath
    // this.kmsKeyId = config.getConfig().aws.s3.privateKmsKeyId
  }

  async create(params: { files: File[]; userId: string; fileUUID: string }) {
    this.logger.log('Document Create Connection: ', this.connection.name);
    const { files, userId, fileUUID } = params;

    // Add safety check for undefined files
    if (!files || !Array.isArray(files) || files.length === 0) {
      throw new Error('No files provided for upload');
    }

    const promises = files.map(async (file) => {
      const fileName = hashFileName(file.originalname);
      // const key = `${this.uploadPrivatePath}/${fileName}`
      const key = `${this.uploadPrivatePath}/${fileName}`;

      await this.fileStorage.upload(
        key,
        file.buffer,
        this.bucketName,
        this.kmsKeyId,
      );

      const createdDocument = this.documentRepository.save(
        this.documentRepository.create({
          name: hashFileName(file.originalname, false),
          url: `${this.uploadPrivatePath}/${key}`,
          mime: file.mimetype,
          key,
          userId,
        }),
      );

      return {
        ...createdDocument,
        fileUUID,
      };
    });

    return await Promise.all(promises);
  }

  async getPaginatedDocumentFieldValues(
    params: { skip: number; take: number },
    documentFieldId: string,
  ) {
    const { skip, take } = params;
    const [items, count] = await this.documentFieldValueRepository
      .createQueryBuilder('documentFieldValue')
      .where('documentFieldValue.documentFieldId = :documentFieldId', {
        documentFieldId,
      })
      .orderBy('documentFieldValue.createdAt', 'ASC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async getPaginatedDocuments(params: { skip: number; take: number }) {
    const { skip, take } = params;
    const [items, count] = await this.documentRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.classifier', 'classifier')
      .leftJoinAndSelect('classifier.classifierTemplate', 'classifierTemplate')
      .orderBy('document.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    // Add friendly file extension and classifier template info to each document
    const itemsWithFileType = items.map((item) => ({
      ...item,
      fileType: getMimeTypeFileExtension(item.mime),
      classifierTemplateId: item.classifier?.classifierTemplateId,
      classifierTemplateName: item.classifier?.classifierTemplate?.templateName,
      llmModel: item.classifier?.llmModel,
      classifier: undefined, // Don't leak full classifier entity to frontend
    }));

    return { items: itemsWithFileType, count };
  }

  async getDocument(documentId: string) {
    const document = await this.documentRepository.findOne({
      where: {
        id: documentId,
      },
    });

    if (document) {
      return {
        ...document,
        fileType: getMimeTypeFileExtension(document.mime),
      };
    }

    return document;
  }

  async getDocumentFields(documentFieldId: string) {
    const documentField = await this.documentFieldRepository.findOne({
      where: {
        id: documentFieldId,
      },
    });

    if (documentField) {
      const document = await this.documentRepository.findOne({
        where: {
          id: documentField.documentId,
        },
      });

      return {
        ...documentField,
        validCount: document?.validCount,
        inValidCount: document?.inValidCount,
        total: document?.totalCount,
      };
    }

    return [];
  }

  async getMappingsByDocumentId(documentId: string) {
    const document = await this.documentRepository.findOne({
      where: {
        id: documentId,
      },
    });

    if (document) {
      return this.fileStorage.getFile(
        document.key,
        this.bucketName,
        document.mime,
      );
    }

    return null;
  }

  async createDocumentFieldMappings(
    documentId: string,
    payload: DocumentFieldMappingDto[],
  ) {
    const document = await this.getDocument(documentId);
    if (document) {
      document.status = DocumentStatusEnum.PROCESSING;

      const filteredFields = payload.filter(
        (field) =>
          field.mappedFieldName !== null &&
          field.mappedFieldName !== 'do_not_import',
      );

      const createdDocumentField = await this.documentFieldRepository.save(
        this.documentFieldRepository.create({
          fields: filteredFields,
          documentId: document.id,
        }),
      );

      document.documentFieldId = createdDocumentField.id;
      await this.documentRepository.save(document);
      await this.documentActivityProducer.processDocumentMappings(
        documentId,
        JSON.stringify(filteredFields),
        ContextProvider.getTenantNameSpace(),
      );
    }
  }

  async updateDocumentClassificationSchema(
    documentId: string,
    classificationSchemaId: string,
  ) {
    const document = await this.getDocument(documentId);
    if (document) {
      document.classificationSchemaId = classificationSchemaId;
      await this.documentRepository.save(document);
      return document;
    }
    throw new Error(`Document with ID ${documentId} not found`);
  }

  async getDocumentWithClassificationSchema(documentId: string) {
    return await this.documentRepository.findOne({
      where: { id: documentId },
      relations: ['classificationSchema'],
    });
  }

  // ============================================================================
  // COLUMN MAPPING METHODS
  // ============================================================================

  async saveColumnMapping(params: {
    documentId: string;
    columnMapping: Record<string, string | null>;
    userId: string;
  }) {
    this.logger.log(
      `💾 Saving column mapping for document: ${params.documentId}`,
    );

    const document = await this.documentRepository.findOne({
      where: { id: params.documentId },
    });

    if (!document) {
      throw new Error(`Document with ID ${params.documentId} not found`);
    }

    // Validate required fields are mapped
    const requiredFields = [
      'uid',
      'original_post_title',
      'comment_message',
      'comment_date',
      'brand_name',
    ];
    const missingRequired = requiredFields.filter(
      (field) => !params.columnMapping[field],
    );

    if (missingRequired.length > 0) {
      return {
        success: false,
        validation: {
          is_valid: false,
          required_fields_mapped: requiredFields.filter(
            (f) => params.columnMapping[f],
          ),
          missing_required: missingRequired,
          warnings: [],
        },
        can_proceed_to_classifier: false,
        message: `Missing required fields: ${missingRequired.join(', ')}`,
      };
    }

    // Save column mapping to document
    document.columnMapping = params.columnMapping;
    await this.documentRepository.save(document);

    this.logger.log(
      `✅ Column mapping saved successfully for document: ${params.documentId}`,
    );

    return {
      success: true,
      validation: {
        is_valid: true,
        required_fields_mapped: requiredFields,
        missing_required: [],
        warnings: [],
      },
      can_proceed_to_classifier: true,
      message: 'Column mapping saved successfully',
    };
  }

  async getColumnMapping(documentId: string) {
    this.logger.log(`🔍 Getting column mapping for document: ${documentId}`);

    const document = await this.documentRepository.findOne({
      where: { id: documentId },
    });

    if (!document) {
      return {
        success: false,
        mapping: null,
        message: `Document with ID ${documentId} not found`,
      };
    }

    return {
      success: true,
      mapping: document.columnMapping,
      message: document.columnMapping
        ? 'Column mapping found'
        : 'No column mapping configured',
    };
  }

  async deleteColumnMapping(documentId: string) {
    this.logger.log(`🗑️ Deleting column mapping for document: ${documentId}`);

    const document = await this.documentRepository.findOne({
      where: { id: documentId },
    });

    if (!document) {
      return {
        success: false,
        deleted_count: 0,
        message: `Document with ID ${documentId} not found`,
      };
    }

    document.columnMapping = undefined;
    await this.documentRepository.save(document);

    return {
      success: true,
      deleted_count: 1,
      message: 'Column mapping deleted successfully',
    };
  }

  async deleteDocument(params: { documentId: string; userId: string }) {
    this.logger.log(`🗑️ Deleting document: ${params.documentId}`);

    const document = await this.documentRepository.findOne({
      where: { id: params.documentId },
    });

    if (!document) {
      throw new Error(`Document with ID ${params.documentId} not found`);
    }

    // Fetch classifier once — used for both job cancellation and dataset cleanup
    const classifier = await this.documentClassifierRepository.findOne({
      where: { documentId: params.documentId },
    });

    // Cancel any active processing job before deletion
    if (document.status === DocumentStatusEnum.PROCESSING && classifier?.taskId) {
      try {
        await this.classifierService.cancelJob(classifier.taskId);
        this.logger.log(
          `✅ Job cancelled before deletion: ${classifier.taskId}`,
        );
      } catch (error) {
        this.logger.warn(
          `⚠️ Failed to cancel job before deletion (proceeding anyway): ${error}`,
        );
      }
    }

    // Soft-delete the document (sets deletedAt via TypeORM @DeleteDateColumn)
    await this.documentRepository.softRemove(document);
    this.logger.log(`✅ Document soft-deleted: ${params.documentId}`);

    let classifierResult = null;
    if (classifier?.documentKey) {
      try {
        const tenantSlug = ContextProvider.getTenantNameSpace();
        classifierResult = await this.classifierService.deleteDataset(
          classifier.documentKey,
          tenantSlug,
        );
        this.logger.log(
          `✅ Dataset deleted from classifier: ${classifier.documentKey}`,
        );
      } catch (error) {
        this.logger.warn(
          `⚠️ Failed to delete dataset from classifier (non-blocking): ${error}`,
        );
      }
    }

    return {
      success: true,
      documentId: params.documentId,
      classifierResult,
    };
  }

  async createDocumentClassifier(params: {
    datasetIdentifier: string;
    documentId: string;
    userId: string;
    userRole: string;
    templateId?: string;
    sentimentPrompt?: string;
    categoryPrompt?: string;
    productPrompt?: string;
    llmModel?: string;
    targetDatasetId?: string;
  }) {
    this.logger.log(
      '🚀 Starting document classifier creation for document:',
      params.documentId,
    );
    this.logger.log(
      'Document Classifier Create Connection: ',
      this.connection.name,
    );

    try {
      // Step 1: Verify document exists and belongs to tenant
      const document = await this.documentRepository.findOne({
        where: { id: params.documentId },
      });

      if (!document) {
        throw new Error(`Document with ID ${params.documentId} not found`);
      }

      this.logger.log('📄 Document found:', {
        id: document.id,
        name: document.name,
        key: document.key,
        mime: document.mime,
      });

      // Step 2: Check if classifier already exists for this document
      const existingClassifier =
        await this.documentClassifierRepository.findOne({
          where: { documentId: params.documentId },
        });

      if (existingClassifier) {
        throw new ConflictException(
          `Document classifier already exists for document ${params.documentId}`,
        );
      }

      // Step 3: Resolve prompts — inherit from existing dataset in append mode
      let sentimentPrompt: string;
      let categoryPrompt: string;
      let productPrompt: string;

      let sentimentOptions: string[] | undefined;
      let categoryOptions: string[] | undefined;
      let productOptions: string[] | undefined;

      const DEFAULT_LLM_MODEL = 'gemini/gemini-2.5-flash';
      let effectiveModel: string = DEFAULT_LLM_MODEL;

      if (params.targetDatasetId) {
        // APPEND MODE — inherit prompts, template, and model from the original dataset's classifier
        this.logger.log(
          `📎 Append mode: inheriting config from dataset "${params.datasetIdentifier}"`,
        );
        const originalClassifier =
          await this.documentClassifierRepository.findOne({
            where: { datasetIdentifier: params.datasetIdentifier },
            order: { createdAt: 'DESC' },
          });

        if (!originalClassifier) {
          throw new Error(
            `Cannot append: no existing classifier found for dataset "${params.datasetIdentifier}"`,
          );
        }

        sentimentPrompt = originalClassifier.sentimentPrompt;
        categoryPrompt = originalClassifier.categoryPrompt;
        productPrompt = originalClassifier.productPrompt;
        effectiveModel = originalClassifier.llmModel || DEFAULT_LLM_MODEL;

        // Inherit template ID so the job-results page shows the correct classifier name
        params.templateId =
          originalClassifier.classifierTemplateId || undefined;

        // Inherit classification options from the template to constrain label sets
        if (params.templateId) {
          try {
            const template =
              await this.classifierTemplateService.getTemplateById({
                templateId: params.templateId,
                userId: params.userId,
                tenantId: ContextProvider.getTenantNameSpace(),
              });
            sentimentOptions = template.sentimentConfig?.map((s) => s.name);
            categoryOptions = template.categoryConfig?.map((c) => c.name);
            productOptions = template.productConfig?.map((p) => p.name);
            this.logger.log('✅ Inherited label options from template');
          } catch (e: any) {
            this.logger.warn(
              `⚠️ Could not fetch template for label options: ${e.message}`,
            );
          }
        }

        this.logger.log(
          '✅ Inherited prompts, model, and template from original classifier',
        );
      } else if (params.templateId) {
        this.logger.log(`🎯 Using template: ${params.templateId}`);
        const template = await this.classifierTemplateService.getTemplateById({
          templateId: params.templateId,
          userId: params.userId,
          tenantId: ContextProvider.getTenantNameSpace(),
        });

        const prompts =
          this.classifierTemplateService.buildPromptsFromTemplate(template);
        sentimentPrompt = prompts.sentimentPrompt;
        categoryPrompt = prompts.categoryPrompt;
        productPrompt = prompts.productPrompt;

        // Extract config names for filter options
        sentimentOptions = template.sentimentConfig?.map((s) => s.name);
        categoryOptions = template.categoryConfig?.map((c) => c.name);
        productOptions = template.productConfig?.map((p) => p.name);

        this.logger.log('✅ Built prompts from template');
      } else {
        this.logger.log('📝 Using provided prompts');
        if (
          !params.sentimentPrompt ||
          !params.categoryPrompt ||
          !params.productPrompt
        ) {
          throw new Error(
            'Either templateId or all prompts (sentiment, category, product) must be provided',
          );
        }
        sentimentPrompt = params.sentimentPrompt;
        categoryPrompt = params.categoryPrompt;
        productPrompt = params.productPrompt;
      }

      // Step 4: Determine effective LLM model
      const ALLOWED_CLASSIFICATION_MODELS = [
        'gemini/gemini-2.5-flash',
        'gemini/gemini-2.5-flash-lite',
        'gemini/gemini-3-flash-preview',
        'cmrs-classifier',
      ];
      if (!params.targetDatasetId && params.llmModel) {
        if (ALLOWED_CLASSIFICATION_MODELS.includes(params.llmModel)) {
          effectiveModel = params.llmModel;
        } else {
          this.logger.warn(`Invalid model: ${params.llmModel}, using default`);
        }
      }

      this.logger.log(`🤖 Using LLM model: ${effectiveModel}`);

      // Step 5: Call external classifier service to queue classification job
      this.logger.log('🔄 Calling external classifier service...');
      this.logger.log('Product Analysis', productPrompt, categoryPrompt);

      // Look up tenant + subscription for token deduction tracking
      let tenantIdForDeduction = '';
      let subscriptionIdForDeduction = '';
      try {
        const { getPublicConnection } = await import(
          '../../tenancy/tenancy.utils'
        );
        const { Tenant } = await import('../../public/tenants/tenant.entity');
        const conn = await getPublicConnection();
        const tenantRepo = conn.getRepository(Tenant);
        const tenantSlug = ContextProvider.getTenantNameSpace();
        const tenant = await tenantRepo
          .createQueryBuilder('tenant')
          .leftJoinAndSelect(
            'tenant.subscriptions',
            'subscription',
            'subscription.isActive = true',
          )
          .orderBy('subscription.createdAt', 'DESC')
          .andWhere('tenant.slug = :tenantSlug', { tenantSlug })
          .getOne();
        tenantIdForDeduction = tenant?.id || '';
        subscriptionIdForDeduction = tenant?.subscriptions?.[0]?.id || '';
      } catch (error) {
        this.logger.warn(
          'Could not resolve tenant/subscription for token tracking:',
          error,
        );
      }

      const classificationResult =
        await this.classifierService.queueS3Classification({
          s3_file_key: document.key,
          dataset_name: params.datasetIdentifier,
          sentiment_prompt: sentimentPrompt,
          category_prompt: categoryPrompt,
          product_prompt: productPrompt,
          batch_size: 250,
          process_all_batches: true,
          save_to_database: true,
          column_mapping: document.columnMapping || undefined,
          tenant_slug: ContextProvider.getTenantNameSpace(),
          tenant_id: tenantIdForDeduction,
          subscription_id: subscriptionIdForDeduction,
          model_name: effectiveModel,
          sentiment_options: sentimentOptions,
          category_options: categoryOptions,
          product_options: productOptions,
          target_dataset_id: params.targetDatasetId || undefined,
        });

      this.logger.log(
        '✅ Classification job queued successfully:',
        classificationResult,
      );

      // Step 6: Extract task_id from response
      const taskId =
        classificationResult.job_id || classificationResult.task_id;
      this.logger.log(`💾 Saving classifier record with task_id: ${taskId}`);

      // Step 7: Save classifier record in database with task_id
      const classifier = await this.documentClassifierRepository.save(
        this.documentClassifierRepository.create({
          datasetIdentifier: params.datasetIdentifier,
          sentimentPrompt: sentimentPrompt,
          categoryPrompt: categoryPrompt,
          productPrompt: productPrompt,
          documentId: params.documentId,
          documentKey: document.key,
          taskId: taskId,
          classifierTemplateId: params.templateId || undefined,
          llmModel: effectiveModel,
          targetDatasetId: params.targetDatasetId || undefined,
        }),
      );

      // Step 8: Update document status to PROCESSING
      await this.documentRepository.update(params.documentId, {
        status: DocumentStatusEnum.PROCESSING,
      });

      this.logger.log(
        '✅ Document classifier created successfully with task_id:',
        taskId,
      );

      // Return combined result
      return {
        ...classifier,
        classificationJob: classificationResult,
      };
    } catch (error) {
      this.logger.error('❌ Document classifier creation failed:', error);

      // Re-throw NestJS HTTP exceptions as-is (e.g. ConflictException)
      if (error instanceof HttpException) {
        throw error;
      }

      // Re-throw with context
      if (error instanceof Error) {
        throw new Error(
          `Failed to create document classifier: ${error.message}`,
        );
      }

      throw new Error(
        'Unknown error occurred while creating document classifier',
      );
    }
  }

  async getClassifierJobResults(params: {
    documentId: string;
    userId: string;
  }) {
    this.logger.log(
      '🔍 Getting classifier job results for document:',
      params.documentId,
    );

    try {
      // Step 1: Find the document classifier record to get task_id
      const classifier = await this.documentClassifierRepository.findOne({
        where: { documentId: params.documentId },
        relations: ['classifierTemplate'],
      });

      if (!classifier) {
        throw new Error(
          `No classifier found for document ${params.documentId}`,
        );
      }

      if (!classifier.taskId) {
        throw new Error(
          `No task_id found for document ${params.documentId} classifier`,
        );
      }

      this.logger.log(`📄 Found classifier with task_id: ${classifier.taskId}`);

      // Step 2: Call external classifier service to get job results
      const jobResults = await this.classifierService.getJobResults(
        classifier.taskId,
      );

      this.logger.log('✅ Job results retrieved successfully');

      // Step 3: Sync document status based on job status
      // Fetch current document status once — used by both SUCCESS and CANCELLED branches
      const currentDoc = await this.documentRepository.findOne({
        where: { id: params.documentId },
      });

      if (
        jobResults.status &&
        ['SUCCESS', 'COMPLETED', 'FINISHED'].includes(
          jobResults.status.toUpperCase(),
        )
      ) {
        // Check if we already processed this completion (idempotency)
        // Also skip if the document has already been reviewed (approved/rejected)
        const alreadyCompleted =
          currentDoc?.status === DocumentStatusEnum.COMPLETED ||
          currentDoc?.status === DocumentStatusEnum.APPROVED ||
          currentDoc?.status === DocumentStatusEnum.REJECTED;

        if (!alreadyCompleted) {
          this.logger.log(
            `Job completed successfully, updating document status to COMPLETED`,
          );

          await this.documentRepository.update(params.documentId, {
            status: DocumentStatusEnum.COMPLETED,
          });

          // Token deduction is handled by the Redis Stream consumer
          // (token-deduction-consumer.service.ts) — no inline deduction needed

          // Notify admins that classification is complete and needs review
          void this.notifyAdminsClassificationComplete({
            documentId: params.documentId,
            documentName: currentDoc?.name || params.documentId,
          });
        }
      } else if (
        jobResults.status &&
        ['REVOKED', 'CANCELLED'].includes(jobResults.status.toUpperCase())
      ) {
        // Skip if document has already been reviewed
        if (
          currentDoc?.status !== DocumentStatusEnum.APPROVED &&
          currentDoc?.status !== DocumentStatusEnum.REJECTED
        ) {
          this.logger.log(
            `Job was cancelled, updating document status to CANCELLED`,
          );

          await this.documentRepository.update(params.documentId, {
            status: DocumentStatusEnum.CANCELLED,
          });
        }
      }

      // Step 4: Return combined information
      return {
        document: {
          id: params.documentId,
        },
        classifier: {
          id: classifier.id,
          taskId: classifier.taskId,
          datasetIdentifier: classifier.datasetIdentifier,
          classifierTemplateId: classifier.classifierTemplateId,
          classifierTemplate: classifier.classifierTemplate
            ? {
                id: classifier.classifierTemplate.id,
                templateName: classifier.classifierTemplate.templateName,
              }
            : undefined,
          llmModel: classifier.llmModel,
          targetDatasetId: classifier.targetDatasetId,
          createdAt: classifier.createdAt,
          updatedAt: classifier.updatedAt,
        },
        jobResults: jobResults,
      };
    } catch (error) {
      this.logger.error('❌ Failed to get classifier job results:', error);

      // Re-throw with context
      if (error instanceof Error) {
        throw new Error(
          `Failed to get classifier job results: ${error.message}`,
        );
      }

      throw new Error(
        'Unknown error occurred while getting classifier job results',
      );
    }
  }

  async cancelClassifierJob(params: { documentId: string; userId: string }) {
    this.logger.log(
      'Cancelling classifier job for document:',
      params.documentId,
    );

    const classifier = await this.documentClassifierRepository.findOne({
      where: { documentId: params.documentId },
    });

    if (!classifier) {
      throw new Error(`No classifier found for document ${params.documentId}`);
    }

    if (!classifier.taskId) {
      throw new Error(
        `No task_id found for document ${params.documentId} classifier`,
      );
    }

    const result = await this.classifierService.cancelJob(classifier.taskId);

    if (result.cancelled) {
      await this.documentRepository.update(params.documentId, {
        status: DocumentStatusEnum.CANCELLED,
      });
    }

    return {
      document: { id: params.documentId },
      taskId: classifier.taskId,
      ...result,
    };
  }

  async pauseClassifierJob(params: { documentId: string; userId: string }) {
    const classifier = await this.documentClassifierRepository.findOne({
      where: { documentId: params.documentId },
    });

    if (!classifier?.taskId) {
      throw new Error(
        `No classifier task found for document ${params.documentId}`,
      );
    }

    const result = await this.classifierService.pauseJob(classifier.taskId);
    return {
      document: { id: params.documentId },
      taskId: classifier.taskId,
      ...result,
    };
  }

  async resumeClassifierJob(params: { documentId: string; userId: string }) {
    const classifier = await this.documentClassifierRepository.findOne({
      where: { documentId: params.documentId },
    });

    if (!classifier?.taskId) {
      throw new Error(
        `No classifier task found for document ${params.documentId}`,
      );
    }

    const result = await this.classifierService.resumeJob(classifier.taskId);
    return {
      document: { id: params.documentId },
      taskId: classifier.taskId,
      ...result,
    };
  }

  async retryClassifierJob(params: { documentId: string; userId: string }) {
    const classifier = await this.documentClassifierRepository.findOne({
      where: { documentId: params.documentId },
    });

    if (!classifier?.taskId) {
      throw new Error(
        `No classifier task found for document ${params.documentId}`,
      );
    }

    const result = await this.classifierService.retryJob(classifier.taskId);
    return {
      document: { id: params.documentId },
      taskId: classifier.taskId,
      ...result,
    };
  }

  async getInvalidRecords(params: {
    documentId: string;
    limit: number;
    offset: number;
  }) {
    this.logger.log(
      '🔍 Getting invalid records for document:',
      params.documentId,
    );

    try {
      // Find the document classifier record to get the dataset name
      const classifier = await this.documentClassifierRepository.findOne({
        where: { documentId: params.documentId },
      });

      if (!classifier) {
        throw new Error(
          `No classifier found for document ${params.documentId}`,
        );
      }

      if (!classifier.datasetIdentifier) {
        throw new Error(
          `No dataset identifier found for document ${params.documentId} classifier`,
        );
      }

      this.logger.log(
        `📄 Found classifier with dataset: ${classifier.datasetIdentifier}`,
      );

      // Call external classifier service to get invalid records
      const invalidRecords = await this.classifierService.getInvalidRecords(
        classifier.datasetIdentifier,
        params.limit,
        params.offset,
      );

      this.logger.log('✅ Invalid records retrieved successfully');

      return invalidRecords;
    } catch (error) {
      this.logger.error('❌ Failed to get invalid records:', error);

      if (error instanceof Error) {
        throw new Error(`Failed to get invalid records: ${error.message}`);
      }

      throw new Error('Unknown error occurred while getting invalid records');
    }
  }

  async listDatasets(search?: string) {
    return this.classifierService.listDatasets(search);
  }

  async approveDocument(params: { documentId: string; userId: string }) {
    const document = await this.documentRepository.findOne({
      where: { id: params.documentId },
    });

    if (!document) {
      throw new NotFoundException(`Document ${params.documentId} not found`);
    }

    if (
      document.status !== DocumentStatusEnum.COMPLETED &&
      document.status !== DocumentStatusEnum.REJECTED
    ) {
      throw new BadRequestException(
        `Cannot approve document with status "${document.status}". Only completed or rejected documents can be approved.`,
      );
    }

    await this.documentRepository.update(params.documentId, {
      status: DocumentStatusEnum.APPROVED,
      reviewedBy: params.userId,
      reviewedAt: new Date(),
      rejectionReason: null,
    });

    return this.documentRepository.findOne({
      where: { id: params.documentId },
    });
  }

  async rejectDocument(params: {
    documentId: string;
    userId: string;
    reason: string;
  }) {
    const document = await this.documentRepository.findOne({
      where: { id: params.documentId },
    });

    if (!document) {
      throw new NotFoundException(`Document ${params.documentId} not found`);
    }

    if (
      document.status !== DocumentStatusEnum.COMPLETED &&
      document.status !== DocumentStatusEnum.APPROVED
    ) {
      throw new BadRequestException(
        `Cannot reject document with status "${document.status}". Only completed or approved documents can be rejected.`,
      );
    }

    await this.documentRepository.update(params.documentId, {
      status: DocumentStatusEnum.REJECTED,
      rejectionReason: params.reason,
      reviewedBy: params.userId,
      reviewedAt: new Date(),
    });

    return this.documentRepository.findOne({
      where: { id: params.documentId },
    });
  }

  async getApprovedDatasetIdentifiers(): Promise<string[]> {
    const classifiers = await this.documentClassifierRepository
      .createQueryBuilder('dc')
      .innerJoin('dc.document', 'doc')
      .where('doc.status = :status', { status: DocumentStatusEnum.APPROVED })
      .andWhere('dc.datasetIdentifier IS NOT NULL')
      .select('dc.datasetIdentifier')
      .getMany();

    return classifiers.map((c) => c.datasetIdentifier);
  }

  async notifyAdminsClassificationComplete(params: {
    documentId: string;
    documentName: string;
  }) {
    try {
      const admins = await this.userRepository.find({
        where: {
          role: In([RoleName.Superuser, RoleName.UserAdmin, RoleName.Admin]),
        },
      });

      if (admins.length === 0) {
        this.logger.warn('No admin users found to notify');
        return;
      }

      const adminEmails = admins.map((a) => a.email);

      const content = await injectVariablesToHTMLTemplate(
        EmailTemplate.ClassificationComplete,
        { DOCUMENT_NAME: params.documentName },
      );

      await this.mailerService.sendEmail(
        adminEmails,
        content,
        EmailSubject.ClassificationComplete,
      );

      this.logger.log(
        `Classification complete notification sent to ${adminEmails.length} admin(s)`,
      );
    } catch (error) {
      this.logger.error(
        'Failed to send classification complete notification:',
        error,
      );
    }
  }
}
