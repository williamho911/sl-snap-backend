import { Inject, Injectable, Logger } from '@nestjs/common';
import { FileStorageService } from '../../../shared/services/file-storage.service';
import { ApiConfigService } from '../../../shared/services/api-config.service';
import sanitize from 'sanitize-filename';
import { v4 as uuidv4 } from 'uuid';
import { Connection, Repository } from 'typeorm';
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
import { DocumentActivityProducer } from '../../../queues/producers/documentActivity.producer';
import { ContextProvider } from '../../../providers/context.provider';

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
  const hash = uuidv4();

  if (!includeHash)
    return `${name ? `${name}-` : ''}${extension ? `.${extension}` : ''}`;
  return `${name ? `${name}-` : ''}${hash}${extension ? `.${extension}` : ''}`;
};

@Injectable()
export class DocumentService {
  private logger = new Logger(DocumentService.name);

  private readonly connection: Connection;
  private readonly documentRepository: Repository<DocumentEntity>;
  private readonly documentFieldRepository: Repository<DocumentFieldEntity>;
  private readonly documentFieldValueRepository: Repository<DocumentFieldValueEntity>;
  private readonly bucketName: string;
  private readonly uploadPrivatePath: string;
  private readonly kmsKeyId: string;

  constructor(
    @Inject(CONNECTION) connection: Connection,
    private fileStorage: FileStorageService,
    private config: ApiConfigService,
    private documentActivityProducer: DocumentActivityProducer,
  ) {
    this.connection = connection;
    this.documentRepository = connection.getRepository(DocumentEntity);
    this.documentFieldRepository =
      connection.getRepository(DocumentFieldEntity);
    this.documentFieldValueRepository = connection.getRepository(
      DocumentFieldValueEntity,
    );
    this.bucketName = this.config.awsS3Config.bucketName;
    this.uploadPrivatePath = 'uploads';
    // this.uploadPrivatePath = config.getConfig().aws.s3.uploadPrivatePath
    // this.kmsKeyId = config.getConfig().aws.s3.privateKmsKeyId
  }

  async create(params: { files: File[]; userId: string; fileUUID: string }) {
    this.logger.log('Document Create Connection: ', this.connection.name);
    const { files, userId, fileUUID } = params;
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
      .orderBy('document.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async getDocument(documentId: string) {
    return await this.documentRepository.findOne({
      where: {
        id: documentId,
      },
    });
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
}
