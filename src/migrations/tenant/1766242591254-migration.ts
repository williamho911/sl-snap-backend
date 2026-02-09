import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1766242591254 implements MigrationInterface {
  name = 'Migration1766242591254';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE IF NOT EXISTS "${schema}"."classifier_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "template_name" character varying NOT NULL, "description" text, "sentiment_config" json NOT NULL, "category_config" json NOT NULL, "product_config" json NOT NULL, "sentiment_prompt" text, "category_prompt" text, "product_prompt" text, "created_by_user_id" character varying NOT NULL, "is_public" boolean NOT NULL DEFAULT false, "tenant_id" character varying, CONSTRAINT "PK_a3a72441c2163f2db423078ad04" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(`DROP TABLE "${schema}"."classifier_templates"`);
  }
}
