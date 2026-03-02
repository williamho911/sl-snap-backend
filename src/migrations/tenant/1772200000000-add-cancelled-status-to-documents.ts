import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddCancelledStatusToDocuments1772200000000 implements MigrationInterface {
  name = 'AddCancelledStatusToDocuments1772200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;
    await queryRunner.query(
      `ALTER TYPE "${schema}"."documents_status_enum" ADD VALUE IF NOT EXISTS 'cancelled'`,
    );
  }

  public async down(_queryRunner: QueryRunner): Promise<void> {
    // PostgreSQL does not support removing values from an enum.
    // To fully revert, you'd need to recreate the enum type, which
    // is destructive. Leaving 'cancelled' in place is safe.
  }
}
