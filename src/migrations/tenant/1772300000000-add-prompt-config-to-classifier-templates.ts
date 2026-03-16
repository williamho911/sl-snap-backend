import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddPromptConfigToClassifierTemplates1772300000000 implements MigrationInterface {
  name = 'AddPromptConfigToClassifierTemplates1772300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "introduction" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "example_input" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "example_output" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "priority" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "priority"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "example_output"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "example_input"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "introduction"`,
    );
  }
}
