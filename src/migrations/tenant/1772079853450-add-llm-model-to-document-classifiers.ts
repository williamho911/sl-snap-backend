import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddLlmModelToDocumentClassifiers1772079853450 implements MigrationInterface {
  name = 'AddLlmModelToDocumentClassifiers1772079853450';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" ADD "llm_model" varchar`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" DROP COLUMN "llm_model"`,
    );
  }
}
