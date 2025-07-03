import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1751537977145 implements MigrationInterface {
  name = 'Migration1751537977145';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."classification_labels" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying NOT NULL, "definition" text NOT NULL, "keywords" text, "status" boolean NOT NULL DEFAULT true, "classification_schema_id" uuid NOT NULL, CONSTRAINT "PK_85aa4d05e0e7d86de3294488da4" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_labels" ADD CONSTRAINT "FK_8767e3cb9eb67b0e3cfc81e6ef0" FOREIGN KEY ("classification_schema_id") REFERENCES "${schema}"."classification_schemas"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_labels" DROP CONSTRAINT "FK_8767e3cb9eb67b0e3cfc81e6ef0"`,
    );
    await queryRunner.query(`DROP TABLE "${schema}"."classification_labels"`);
  }
}
