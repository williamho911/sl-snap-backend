import { Inject, Injectable, Logger } from '@nestjs/common';
import { FileStorageService } from '../../../shared/services/file-storage.service';
import { ApiConfigService } from '../../../shared/services/api-config.service';
import sanitize from 'sanitize-filename';
import { v4 as uuidv4 } from 'uuid';
import { Connection, Repository } from 'typeorm';
import { CONNECTION } from '../../tenancy/tenancy.symbols';
import { DocumentEntity } from './entities/document.entity';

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
  private readonly bucketName: string;
  private readonly uploadPrivatePath: string;
  private readonly kmsKeyId: string;

  constructor(
    @Inject(CONNECTION) connection: Connection,
    private fileStorage: FileStorageService,
    private config: ApiConfigService,
  ) {
    this.connection = connection;
    this.documentRepository = connection.getRepository(DocumentEntity);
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

  async getPaginatedDocuments(params: { skip: number; take: number }) {
    const { skip, take } = params;
    const [items, count] = await this.documentRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.user', 'user')
      .orderBy('document.createdAt', 'DESC')
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return { items, count };
  }

  async getMappingsByDocumentId(documentId: string) {
    const document = await this.documentRepository.findOne({
      where: {
        id: documentId,
      },
    });

    if (document) {
      return this.fileStorage.getFile(document.key, this.bucketName);
    }

    return null;
  }
}
