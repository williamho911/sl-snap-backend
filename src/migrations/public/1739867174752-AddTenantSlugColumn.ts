import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTenantSlugColumn1739867174752 implements MigrationInterface {
  name = 'AddTenantSlugColumn1739867174752';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tenants" ADD "slug" character varying(100) NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "tenants" ADD CONSTRAINT "UQ_2310ecc5cb8be427097154b18fc" UNIQUE ("slug")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "tenants" DROP CONSTRAINT "UQ_2310ecc5cb8be427097154b18fc"`,
    );
    await queryRunner.query(`ALTER TABLE "tenants" DROP COLUMN "slug"`);
  }
}
