import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSubscriptionNotes1743416830928 implements MigrationInterface {
    name = 'AddSubscriptionNotes1743416830928'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "subscriptions" ADD "notes" character varying(300)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "subscriptions" DROP COLUMN "notes"`);
    }

}
