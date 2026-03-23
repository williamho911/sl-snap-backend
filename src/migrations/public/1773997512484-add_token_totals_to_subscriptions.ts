import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddTokenTotalsToSubscriptions1773997512484
  implements MigrationInterface
{
  name = 'AddTokenTotalsToSubscriptions1773997512484';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "total_input_tokens" bigint NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" ADD "total_output_tokens" bigint NOT NULL DEFAULT '0'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "total_output_tokens"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscriptions" DROP COLUMN "total_input_tokens"`,
    );
  }
}
