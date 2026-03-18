import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddTargetDatasetIdToDocumentClassifiers1772500000000 implements MigrationInterface {
  name = 'AddTargetDatasetIdToDocumentClassifiers1772500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" ADD "target_dataset_id" varchar`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" DROP COLUMN "target_dataset_id"`,
    );
  }
}
