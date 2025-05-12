export type AWSS3Config = {
  enabled: boolean;
  bucketRegion: string;
  bucketApiVersion: string;
  bucketName: string;
  privateBucketName?: string;
  signUrlExpireSeconds?: number;
  uploadPath?: string;
};
