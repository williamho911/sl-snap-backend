import { Injectable } from '@nestjs/common';
import { ApiConfigService } from './api-config.service';
import { GetObjectCommand, S3 } from '@aws-sdk/client-s3';
import { AWSS3Config } from '../shared.types';
import _ from 'lodash';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { ExcelStreamService } from './excel-stream.service';

@Injectable()
export class FileStorageService {
  // private readonly logger = new Logger(FileStorageService.name);
  // private readonly signUrlExpireSeconds: number;

  constructor(
    private readonly config: ApiConfigService,
    private readonly excelStreamService: ExcelStreamService,
  ) {}

  private getBucketNameByEnvironment(bucketName: string): string {
    return getBucketName(bucketName, this.config.nodeEnv);
  }

  private async getStorageInstance(bucket: string) {
    const storage = createOrGetStorageInstance(this.config.awsS3Config);

    // We intentionally do not call this function for the real AWS S3, due to it
    // is going to use a different bucket policy.
    if (!this.config.awsS3Config.enabled) {
      await createBucketIfNotExist(bucket, storage);
    }

    return storage;
  }

  private parseCsvStreamV2(
    stream: NodeJS.ReadableStream,
    rowCount = 25,
  ): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const resolved = false;
      const rows: any[] = [];
      let currRow = 0;

      const parser = csvParser()
        .on('data', (row) => {
          if (currRow < rowCount) {
            currRow++;
            rows.push(row);
          } else {
            parser.destroy();
            resolve(rows);
          }
        })
        .on('end', () => {
          if (!resolved) {
            resolve([]);
          }
        })
        .on('error', (err) => {
          reject(err);
        });

      stream.pipe(parser);
    });
  }

  private parseCsvStreamForAllRows(
    stream: NodeJS.ReadableStream,
  ): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const rows: any[] = [];

      const parser = csvParser()
        .on('data', (row) => {
          rows.push(row); // process each row as it comes
        })
        .on('end', () => {
          resolve(rows); // all rows have been read
        })
        .on('error', (err) => {
          reject(err); // handle any errors
        });

      stream.pipe(parser);
    });
  }

  async readAllFileValues(key: string, bucketName: string) {
    const bucket = this.getBucketNameByEnvironment(bucketName);
    const storage = await this.getStorageInstance(bucket);
    const fileObject = await storage.getObject({ Bucket: bucket, Key: key });
    const stream = fileObject.Body as NodeJS.ReadableStream;

    const rows = await this.parseCsvStreamForAllRows(stream);

    return {
      columns: Object.keys(rows[0]),
      data: rows,
      totalRows: rows.length,
    };
  }

  async getExcelFileStream(key: string, bucketName: string) {
    const bucket = this.getBucketNameByEnvironment(bucketName);
    const command = new GetObjectCommand({ Bucket: bucket, Key: key });
    const storage = await this.getStorageInstance(bucket);
    const response = await storage.send(command);

    return response.Body as Readable;
  }

  async getFile(key: string, bucketName: string, mime: string) {
    const bucket = this.getBucketNameByEnvironment(bucketName);
    const storage = await this.getStorageInstance(bucket);
    const fileObject = await storage.getObject({ Bucket: bucket, Key: key });
    const stream = fileObject.Body as NodeJS.ReadableStream;

    if (mime === 'text/csv') {
      const rows = await this.parseCsvStreamV2(stream);

      return {
        columns: Object.keys(rows[0]),
        data: rows,
        totalRows: rows.length,
      };
    } else {
      const parsedExcel =
        await this.excelStreamService.processExcelFromS3(stream);

      return {
        columns: Object.keys(parsedExcel[0]),
        data: parsedExcel,
        totalRows: parsedExcel.length,
      };
    }
  }

  async upload(
    key: string,
    data: Buffer,
    bucketName: string,
    kmsKeyId: string,
  ): Promise<void> {
    const bucket = this.getBucketNameByEnvironment(bucketName);
    const storage = await this.getStorageInstance(bucket);
    await storage.putObject({
      Bucket: bucket,
      Key: key,
      Body: data,
      ACL: 'private',
      ServerSideEncryption: this.config.awsS3Config.enabled
        ? 'aws:kms'
        : undefined,
      SSEKMSKeyId: this.config.awsS3Config.enabled ? kmsKeyId : undefined,
    });
  }
}

export function getBucketName(bucket: string, environment: string): string {
  if (environment === 'test') {
    return `${bucket}`;
  }

  return bucket;
}

export const createOrGetStorageInstance = _.once((config: AWSS3Config): S3 => {
  if (config.enabled) {
    // AWS S3
    return new S3({
      region: config.bucketRegion,
    });
  }

  // MinIO
  return new S3({
    // endpoint: config.minioBaseUrl,
    // forcePathStyle: true,
    // credentials: {
    //   accessKeyId: config.minioUsername,
    //   secretAccessKey: config.minioPassword,
    // },
  });
});

export async function createBucketIfNotExist(
  bucket: string,
  storage: S3,
): Promise<void> {
  try {
    await storage.createBucket({ Bucket: bucket });

    await storage.putBucketPolicy({
      Bucket: bucket,
      // Allow anonymous users to download any file. This is for local
      // development only.
      // See: https://docs.aws.amazon.com/AmazonS3/latest/userguide/example-bucket-policies.html#example-bucket-policies-use-case-2
      //
      // IMPORTANT: On dev/staging/production, we may want to use different
      // policy. We planed to allow CloudFront to have read access to all
      // files, while no user should be allowed to access AWS S3 directly.
      // See: https://docs.aws.amazon.com/AmazonS3/latest/userguide/example-bucket-policies.html#example-bucket-policies-cloudfront
      Policy: JSON.stringify({
        Version: '2012-10-17',
        Statement: [
          {
            Sid: 'PublicRead',
            Effect: 'Allow',
            Principal: '*',
            Action: ['s3:GetObject', 's3:GetObjectVersion'],
            Resource: [`arn:aws:s3:::${bucket}/*`],
          },
        ],
      }),
    });
  } catch (error: any) {
    if (error?.Code === 'BucketAlreadyOwnedByYou') {
      return;
    }

    throw error;
  }
}
