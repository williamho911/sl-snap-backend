import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddSubscriptionPlanModules1741765862874
  implements MigrationInterface
{
  name = 'AddSubscriptionPlanModules1741765862874';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "modules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "is_active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "name" character varying(100) NOT NULL, "identifier" character varying(100) NOT NULL, "description" character varying(255), CONSTRAINT "UQ_0b49a9db72c773ed806c9a0a3c5" UNIQUE ("identifier"), CONSTRAINT "PK_7dbefd488bd96c5bf31f0ce0c95" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "subscription_plan_modules" ("subscription_plan_id" uuid NOT NULL, "module_id" uuid NOT NULL, CONSTRAINT "PK_995d18ea95bfb48d4c2f06ceefe" PRIMARY KEY ("subscription_plan_id", "module_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_ca8889f7303d531a0d55049876" ON "subscription_plan_modules" ("subscription_plan_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_639ea9b902c1612f9b734f7e31" ON "subscription_plan_modules" ("module_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plan_modules" ADD CONSTRAINT "FK_ca8889f7303d531a0d55049876a" FOREIGN KEY ("subscription_plan_id") REFERENCES "subscription_plans"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plan_modules" ADD CONSTRAINT "FK_639ea9b902c1612f9b734f7e31a" FOREIGN KEY ("module_id") REFERENCES "modules"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "subscription_plan_modules" DROP CONSTRAINT "FK_639ea9b902c1612f9b734f7e31a"`,
    );
    await queryRunner.query(
      `ALTER TABLE "subscription_plan_modules" DROP CONSTRAINT "FK_ca8889f7303d531a0d55049876a"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_639ea9b902c1612f9b734f7e31"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_ca8889f7303d531a0d55049876"`,
    );
    await queryRunner.query(`DROP TABLE "subscription_plan_modules"`);
    await queryRunner.query(`DROP TABLE "modules"`);
  }
}
