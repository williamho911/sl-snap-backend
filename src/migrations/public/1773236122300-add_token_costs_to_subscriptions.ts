import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTokenCostsToSubscriptions1773236122300
  implements MigrationInterface
{
  name = 'AddTokenCostsToSubscriptions1773236122300';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" ADD "completion_cost" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" ADD "prompt_cost" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "completion_cost" integer NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "prompt_cost" integer NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "prompt_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "completion_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" DROP COLUMN "prompt_cost"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plans" DROP COLUMN "completion_cost"`,
    );
  }
}
