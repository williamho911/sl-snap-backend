import { Process, Processor } from '@nestjs/bull';
import { QueueMetadata } from '../../../../queues/metadata/QueueMetadata';
import * as Bull from 'bull';
import { getTenantConnection } from '../../../tenancy/tenancy.utils';
import {
  DocumentEntity,
  DocumentFieldEntity,
} from '../entities/document.entity';
import { FileStorageService } from '../../../../shared/services/file-storage.service';
import { ApiConfigService } from '../../../../shared/services/api-config.service';
import {
  DocumentFieldValueEntity,
  DocumentStatusEnum,
} from '../entities/documentField.entity';
import { Logger } from '@nestjs/common';
import _ from 'lodash';

@Processor(QueueMetadata.document.queueName)
export class ProcessDocumentConsumer {
  private readonly _logger = new Logger(ProcessDocumentConsumer.name);

  constructor(
    private fileStorage: FileStorageService,
    private config: ApiConfigService,
  ) {}

  @Process({
    name: QueueMetadata.document.documentActivity.processDocumentMappings,
    concurrency: 1,
  })
  async documentUploaded(
    job: Bull.Job<{
      documentId: string;
      fields: string;
      tenantNamespace: string;
    }>,
  ) {
    try {
      const { documentId, tenantNamespace } = job.data;
      const tenantConnection = await getTenantConnection(tenantNamespace);

      const _documentRepo = tenantConnection.getRepository(DocumentEntity);
      const _documentFieldRepo =
        tenantConnection.getRepository(DocumentFieldEntity);
      const _documentFieldValueRepo = tenantConnection.getRepository(
        DocumentFieldValueEntity,
      );

      const document = await _documentRepo.findOne({
        where: {
          id: documentId,
        },
      });
      const documentField = await _documentFieldRepo.findOne({
        where: {
          documentId: documentId,
        },
      });

      if (documentField && document) {
        if (document.mime === 'text/csv') {
          const rawValues = await this.fileStorage.readAllFileValues(
            document.key,
            this.config.awsS3Config.bucketName,
          );
          const parsedFields = JSON.parse(job.data.fields);
          const chunkSize = 20;
          let inValidCount = 0;

          for (let i = 0; i <= rawValues.totalRows; i += chunkSize) {
            console.log('CHUNK', i, i + chunkSize);
            const chunk = rawValues.data.slice(i, i + chunkSize);
            const insertItems: DocumentFieldValueEntity[] = [];

            // Process each item in the chunk
            for (const item of chunk) {
              let isDataIncomplete = false;
              const transformedItem: Record<string, any> = {}; // Create NEW object for each item

              // Transform the item based on field mappings
              for (const map of parsedFields) {
                if (_.isEmpty(item[map.columnName])) {
                  isDataIncomplete = true;
                }
                transformedItem[map.mappedFieldName] = item[map.columnName];
              }

              // Create and add the field value entity
              const fieldValue = _documentFieldValueRepo.create({
                documentFieldId: documentField.id,
                documentFieldValue: transformedItem,
              });
              insertItems.push(fieldValue);
              await _documentFieldValueRepo.save(insertItems);

              // Count invalid items
              if (isDataIncomplete) {
                inValidCount += 1;
              }
            }

            // Bulk save all items in the chunk
            // await _documentFieldValueRepo.save(insertItems);
            console.log('Saved chunk with', insertItems.length, 'items');
          }

          document.totalCount = rawValues.totalRows;
          document.inValidCount = inValidCount;
          document.validCount = rawValues.totalRows - inValidCount;
          document.status = DocumentStatusEnum.COMPLETED;
          await _documentRepo.save(document);
          this._logger.log(
            'Import completed for document with id: ',
            documentId,
          );
        } else {
          const rawValues = await this.fileStorage.getFile(
            document.key,
            this.config.awsS3Config.bucketName,
            'xlxs',
          );

          const parsedFields = JSON.parse(job.data.fields);
          const chunkSize = 20;
          let inValidCount = 0;

          for (let i = 0; i <= rawValues.totalRows; i += chunkSize) {
            console.log('CHUNK', i, i + chunkSize);
            const chunk = rawValues.data.slice(i, i + chunkSize);
            const insertItems: DocumentFieldValueEntity[] = [];

            // Process each item in the chunk
            for (const item of chunk) {
              let isDataIncomplete = false;
              const transformedItem: Record<string, any> = {}; // Create NEW object for each item

              // Transform the item based on field mappings
              for (const map of parsedFields) {
                if (_.isEmpty(item[String(map.columnName)])) {
                  isDataIncomplete = true;
                }
                transformedItem[map.mappedFieldName] = item[map.columnName];
              }

              // Create and add the field value entity
              const fieldValue = _documentFieldValueRepo.create({
                documentFieldId: documentField.id,
                documentFieldValue: transformedItem,
              });
              insertItems.push(fieldValue);
              await _documentFieldValueRepo.save(insertItems);

              // Count invalid items
              if (isDataIncomplete) {
                inValidCount += 1;
              }
            }

            // Bulk save all items in the chunk
            // await _documentFieldValueRepo.save(insertItems);
            console.log('Saved chunk with', insertItems.length, 'items');
          }

          document.totalCount = rawValues.totalRows;
          document.inValidCount = inValidCount;
          document.validCount = rawValues.totalRows - inValidCount;
          document.status = DocumentStatusEnum.COMPLETED;
          await _documentRepo.save(document);
          this._logger.log(
            'Import completed for excel file with document with id: ',
            documentId,
          );
        }
      }
    } catch (ex) {
      console.log('Exception', ex);
    }
  }
}
