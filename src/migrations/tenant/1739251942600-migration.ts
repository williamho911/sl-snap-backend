import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1739251942600 implements MigrationInterface {
  name = 'Migration1739251942600';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."user_otps" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "user_id" uuid NOT NULL, "code" character varying(6) NOT NULL, "type" character varying(20) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "is_used" boolean NOT NULL DEFAULT false, "metadata" character varying(100), CONSTRAINT "PK_058cf61bf2024c3a3c3bfc4e1b7" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_e91ac77ead5e7f97b11a6fba6b" ON "${schema}"."user_otps" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."user_otps" ADD CONSTRAINT "FK_e91ac77ead5e7f97b11a6fba6b3" FOREIGN KEY ("user_id") REFERENCES "${schema}"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."user_otps" DROP CONSTRAINT "FK_e91ac77ead5e7f97b11a6fba6b3"`,
    );
    await queryRunner.query(
      `DROP INDEX "${schema}"."IDX_e91ac77ead5e7f97b11a6fba6b"`,
    );
    await queryRunner.query(`DROP TABLE "${schema}"."user_otps"`);
  }
}
