import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1766166778838 implements MigrationInterface {
  name = 'Migration1766166778838';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."document_classifiers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "dataset_identifier" character varying NOT NULL, "sentiment_prompt" text NOT NULL, "category_prompt" text NOT NULL, "product_prompt" text NOT NULL, "document_key" character varying NOT NULL, "document_id" uuid NOT NULL, CONSTRAINT "REL_d05d4ab81d4ecf91f1ba4c8f31" UNIQUE ("document_id"), CONSTRAINT "PK_81916a8476fd8d70a0e19abe3a1" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" ADD CONSTRAINT "FK_d05d4ab81d4ecf91f1ba4c8f319" FOREIGN KEY ("document_id") REFERENCES "${schema}"."documents"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."document_classifiers" DROP CONSTRAINT "FK_d05d4ab81d4ecf91f1ba4c8f319"`,
    );
    await queryRunner.query(`DROP TABLE "${schema}"."document_classifiers"`);
  }
}
