import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1751954167157 implements MigrationInterface {
  name = 'Migration1751954167157';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD "abbreviation" character varying(10) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD "examples" text`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP COLUMN "examples"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP COLUMN "abbreviation"`,
    );
  }
}
