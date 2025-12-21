import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAmaQuotaToSubscriptions1760635948568
  implements MigrationInterface
{
  name = 'AddAmaQuotaToSubscriptions1760635948568';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" ADD "ama_quota" integer NOT NULL DEFAULT '5'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "ama_quota" integer NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "ama_quota"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" DROP COLUMN "ama_quota"`,
    );
  }
}
