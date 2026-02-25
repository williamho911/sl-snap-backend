import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddClassifierTemplateIdToDocumentClassifiers1772004297957 implements MigrationInterface {
  name = 'AddClassifierTemplateIdToDocumentClassifiers1772004297957';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" ADD "classifier_template_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" ADD CONSTRAINT "FK_document_classifiers_classifier_template" FOREIGN KEY ("classifier_template_id") REFERENCES "${schema}"."classifier_templates"("id") ON DELETE SET NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" DROP CONSTRAINT "FK_document_classifiers_classifier_template"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" DROP COLUMN "classifier_template_id"`,
    );
  }
}
