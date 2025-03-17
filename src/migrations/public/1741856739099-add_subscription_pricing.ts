import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSubscriptionPricing1741856739099 implements MigrationInterface {
  name = 'AddSubscriptionPricing1741856739099';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "original_price" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "discount_percentage" numeric(5,2) NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "final_price" numeric(10,2) NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "final_price"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "discount_percentage"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "original_price"`,
    );
  }
}
