import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1766271588989 implements MigrationInterface {
  name = 'Migration1766271588989'

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(`ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "sentiment_prompt"`);
await queryRunner.query(`ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "category_prompt"`);
await queryRunner.query(`ALTER TABLE "${schema}"."classifier_templates" DROP COLUMN "product_prompt"`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection.options as PostgresConnectionOptions;
    await queryRunner.query(`ALTER TABLE "${schema}"."classifier_templates" ADD "product_prompt" text`);
await queryRunner.query(`ALTER TABLE "${schema}"."classifier_templates" ADD "category_prompt" text`);
await queryRunner.query(`ALTER TABLE "${schema}"."classifier_templates" ADD "sentiment_prompt" text`);
  }
}
