import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1748367478022 implements MigrationInterface {
  name = 'Migration1748367478022';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."document_field_values" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "document_field_value" jsonb, "document_field_id" character varying NOT NULL, CONSTRAINT "PK_39dbb62420aa5f11fc361d80e40" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "${schema}"."document_fields" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "fields" jsonb, "document_id" character varying NOT NULL, CONSTRAINT "PK_e634eb47e76df31762177585402" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TYPE "${schema}"."documents_status_enum" AS ENUM('pending', 'processing', 'completed')`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD "status" "${schema}"."documents_status_enum" NOT NULL DEFAULT 'pending'`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD "document_field_id" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN "document_field_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN "status"`,
    );
    await queryRunner.query(`DROP TYPE "${schema}"."documents_status_enum"`);
    await queryRunner.query(`DROP TABLE "${schema}"."document_fields"`);
    await queryRunner.query(`DROP TABLE "${schema}"."document_field_values"`);
  }
}
