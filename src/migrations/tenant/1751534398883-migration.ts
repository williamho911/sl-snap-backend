import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1751534398883 implements MigrationInterface {
  name = 'Migration1751534398883';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP CONSTRAINT "FK_c7481daf5059307842edef74d73"`,
    );
    await queryRunner.query(
      `DROP INDEX "${schema}"."IDX_c7481daf5059307842edef74d7"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN "user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD "user_id" character varying`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN "user_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD "user_id" uuid NOT NULL`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_c7481daf5059307842edef74d7" ON "${schema}"."documents" ("user_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD CONSTRAINT "FK_c7481daf5059307842edef74d73" FOREIGN KEY ("user_id") REFERENCES "${schema}"."users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }
}
