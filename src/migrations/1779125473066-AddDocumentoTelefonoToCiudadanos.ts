import { MigrationInterface, QueryRunner } from "typeorm";

export class AddDocumentoTelefonoToCiudadanos1779125473066 implements MigrationInterface {
    name = 'AddDocumentoTelefonoToCiudadanos1779125473066'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP FOREIGN KEY \`FK_incidentes_bus_id\``);
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP FOREIGN KEY \`FK_incidentes_turno_id\``);
        await queryRunner.query(`DROP INDEX \`IDX_incidentes_codigo\` ON \`incidentes\``);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` ADD \`tipoDocumento\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` ADD \`numeroDocumento\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` ADD \`telefono\` varchar(255) NULL`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD UNIQUE INDEX \`IDX_13afb11c969a41d2c236d5f34f\` (\`codigo\`)`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD CONSTRAINT \`FK_f0f01dd4e8696bc2e27b9043d4b\` FOREIGN KEY (\`turno_id\`) REFERENCES \`turnos\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD CONSTRAINT \`FK_55bc91042dbdc44991709babcfa\` FOREIGN KEY (\`bus_id\`) REFERENCES \`buses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP FOREIGN KEY \`FK_55bc91042dbdc44991709babcfa\``);
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP FOREIGN KEY \`FK_f0f01dd4e8696bc2e27b9043d4b\``);
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP INDEX \`IDX_13afb11c969a41d2c236d5f34f\``);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` DROP COLUMN \`telefono\``);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` DROP COLUMN \`numeroDocumento\``);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` DROP COLUMN \`tipoDocumento\``);
        await queryRunner.query(`CREATE UNIQUE INDEX \`IDX_incidentes_codigo\` ON \`incidentes\` (\`codigo\`)`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD CONSTRAINT \`FK_incidentes_turno_id\` FOREIGN KEY (\`turno_id\`) REFERENCES \`turnos\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD CONSTRAINT \`FK_incidentes_bus_id\` FOREIGN KEY (\`bus_id\`) REFERENCES \`buses\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

}
