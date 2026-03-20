import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddCreditQuotaToSubscriptions1773233823428
  implements MigrationInterface
{
  name = 'AddCreditQuotaToSubscriptions1773233823428';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "credit_quota" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" ADD "credit_quota" integer NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" DROP COLUMN "credit_quota"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "credit_quota"`,
    );
  }
}
