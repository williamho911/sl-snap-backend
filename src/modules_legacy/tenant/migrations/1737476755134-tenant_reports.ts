import type { MigrationInterface, QueryRunner } from 'typeorm';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class TenantReports1737476755134 implements MigrationInterface {
  name = 'TenantReports1737476755134';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `CREATE TABLE "${schema}"."reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "report_name" character varying NOT NULL, CONSTRAINT "UQ_3e72527119cf0839e817f51f3d9" UNIQUE ("report_name"), CONSTRAINT "PK_d9013193989303580053c0b5ef6" PRIMARY KEY ("id"))`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(`DROP TABLE "${schema}"."reports"`);
  }
}
