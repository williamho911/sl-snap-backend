import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class Migration1751453867041 implements MigrationInterface {
  name = 'Migration1751453867041';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD "parent_id" uuid`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD "level" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD "sort_order" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD "path" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" ADD CONSTRAINT "FK_1419d80637aa477ed1bfbf37536" FOREIGN KEY ("parent_id") REFERENCES "${schema}"."classification_schemas"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP CONSTRAINT "FK_1419d80637aa477ed1bfbf37536"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP COLUMN "path"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP COLUMN "sort_order"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP COLUMN "level"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."classification_schemas" DROP COLUMN "parent_id"`,
    );
  }
}
