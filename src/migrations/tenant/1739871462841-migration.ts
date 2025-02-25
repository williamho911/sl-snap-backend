import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1739871462841 implements MigrationInterface {
  name = 'Migration1739871462841';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."user_tenants" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "user_id" uuid NOT NULL, "tenant_slug" character varying(100) NOT NULL, CONSTRAINT "UQ_73f31af99f024ac20ce39078a52" UNIQUE ("user_id", "tenant_slug"), CONSTRAINT "PK_aff681c6ee0171ce3cb116ea83f" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_63a8ef4ed4fad61231cdfc3dc6" ON "${schema}"."user_tenants" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."user_tenants" ADD CONSTRAINT "FK_63a8ef4ed4fad61231cdfc3dc63" FOREIGN KEY ("user_id") REFERENCES "${schema}"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."user_tenants" DROP CONSTRAINT "FK_63a8ef4ed4fad61231cdfc3dc63"`,
    );
    await queryRunner.query(
      `DROP INDEX "${schema}"."IDX_63a8ef4ed4fad61231cdfc3dc6"`,
    );
    await queryRunner.query(`DROP TABLE "${schema}"."user_tenants"`);
  }
}
