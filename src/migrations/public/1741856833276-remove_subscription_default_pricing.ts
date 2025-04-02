import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveSubscriptionDefaultPricing1741856833276
  implements MigrationInterface
{
  name = 'RemoveSubscriptionDefaultPricing1741856833276';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ALTER COLUMN "original_price" DROP DEFAULT`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ALTER COLUMN "final_price" DROP DEFAULT`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ALTER COLUMN "final_price" SET DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ALTER COLUMN "original_price" SET DEFAULT '0'`,
    );
  }
}
