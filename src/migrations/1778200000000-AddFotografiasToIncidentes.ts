import { MigrationInterface, QueryRunner } from "typeorm";

export class AddFotografiasToIncidentes1778200000000 implements MigrationInterface {
    name = 'AddFotografiasToIncidentes1778200000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD \`fotografias\` text NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP COLUMN \`fotografias\``);
    }
}
