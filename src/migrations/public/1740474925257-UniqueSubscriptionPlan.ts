import { MigrationInterface, QueryRunner } from 'typeorm';

export class UniqueSubscriptionPlan1740474925257 implements MigrationInterface {
  name = 'UniqueSubscriptionPlan1740474925257';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" ADD CONSTRAINT "UQ_ae18a0f6e0143f06474aa8cef1f" UNIQUE ("name")`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" DROP CONSTRAINT "UQ_ae18a0f6e0143f06474aa8cef1f"`,
    );
  }
}
