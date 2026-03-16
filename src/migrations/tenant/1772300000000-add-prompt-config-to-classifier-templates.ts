import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddPromptConfigToClassifierTemplates1772300000000 implements MigrationInterface {
  name = 'AddPromptConfigToClassifierTemplates1772300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "sentiment_prompt_config" json`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "category_prompt_config" json`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" ADD "product_prompt_config" json`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "product_prompt_config"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "category_prompt_config"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "sentiment_prompt_config"`,
    );
  }
}
