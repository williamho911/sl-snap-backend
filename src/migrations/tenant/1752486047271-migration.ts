import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1752486047271 implements MigrationInterface {
  name = 'Migration1752486047271';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD "classification_schema_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD CONSTRAINT "FK_1f04684b1baa7f4c4bfb3599f5f" FOREIGN KEY ("classification_schema_id") REFERENCES "${schema}"."classification_schemas"("id") ON DELETE SET NULL ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP CONSTRAINT "FK_1f04684b1baa7f4c4bfb3599f5f"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN "classification_schema_id"`,
    );
  }
}
