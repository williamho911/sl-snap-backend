import { MigrationInterface, QueryRunner } from 'typeorm';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';

export class AddDatasetApprovalFlow1774600000000 implements MigrationInterface {
  name = 'AddDatasetApprovalFlow1774600000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;

    // Add new enum values
    await queryRunner.query(
      `ALTER TYPE "${schema}"."documents_status_enum" ADD VALUE IF NOT EXISTS 'approved'`,
    );
    await queryRunner.query(
      `ALTER TYPE "${schema}"."documents_status_enum" ADD VALUE IF NOT EXISTS 'rejected'`,
    );

    // Add review columns
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD COLUMN IF NOT EXISTS "rejection_reason" text`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD COLUMN IF NOT EXISTS "reviewed_by" varchar`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" ADD COLUMN IF NOT EXISTS "reviewed_at" timestamp`,
    );

    // Update existing completed documents as approved
    await queryRunner.query(
      `UPDATE "${schema}"."documents" SET status = 'approved' WHERE status = 'completed'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const { schema } = queryRunner.connection
      .options as PostgresConnectionOptions;

    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN IF EXISTS "reviewed_at"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN IF EXISTS "reviewed_by"`,
    );
    await queryRunner.query(
      `ALTER TABLE "${schema}"."documents" DROP COLUMN IF EXISTS "rejection_reason"`,
    );

    // Update approved documents back to completed to fit old enum values
    await queryRunner.query(
      `UPDATE "${schema}"."documents" SET status = 'completed' WHERE status = 'approved'`,
    );

    // PostgreSQL does not support removing values from an enum.
  }
}
