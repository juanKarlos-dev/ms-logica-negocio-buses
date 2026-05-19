import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePersonasConductoresTurnos1777348084663 implements MigrationInterface {
    name = 'CreatePersonasConductoresTurnos1777348084663'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`personas\` (\`id\` int NOT NULL AUTO_INCREMENT, \`security_user_id\` varchar(80) NULL, \`nombres\` varchar(100) NOT NULL, \`apellidos\` varchar(100) NOT NULL, \`tipo_documento\` enum ('CC', 'CE', 'PASAPORTE') NOT NULL, \`numero_documento\` varchar(30) NOT NULL, \`email\` varchar(120) NOT NULL, \`telefono\` varchar(30) NULL, \`fecha_nacimiento\` date NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_1f10bd37897faa652245da4fa0\` (\`security_user_id\`), UNIQUE INDEX \`IDX_8636062e926a684e8e3a58d50a\` (\`numero_documento\`), UNIQUE INDEX \`IDX_6019651944f62d09f56ff66f60\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`conductores\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`numero_licencia\` varchar(40) NOT NULL, \`fecha_vencimiento_licencia\` date NOT NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`persona_id\` int NOT NULL, \`empresa_id\` int NOT NULL, UNIQUE INDEX \`IDX_0a995dcd9f4766fbc2a00622c1\` (\`codigo\`), UNIQUE INDEX \`IDX_2580efaec82bc9f8e41d339ba8\` (\`numero_licencia\`), UNIQUE INDEX \`REL_bc0266d66cf1bb0692fe14a01c\` (\`persona_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`turnos\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`fecha_inicio_programada\` timestamp NOT NULL, \`fecha_fin_programada\` timestamp NOT NULL, \`fecha_inicio_real\` timestamp NULL, \`fecha_fin_real\` timestamp NULL, \`estado\` enum ('PROGRAMADO', 'EN_CURSO', 'FINALIZADO', 'CANCELADO') NOT NULL DEFAULT 'PROGRAMADO', \`observaciones_inicio\` varchar(255) NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`conductor_id\` int NOT NULL, \`bus_id\` int NOT NULL, \`empresa_id\` int NOT NULL, UNIQUE INDEX \`IDX_b8182a95b443d383b237849cb4\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`conductores\` ADD CONSTRAINT \`FK_bc0266d66cf1bb0692fe14a01c6\` FOREIGN KEY (\`persona_id\`) REFERENCES \`personas\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`conductores\` ADD CONSTRAINT \`FK_070ef78ae19c573994f6a55e7e8\` FOREIGN KEY (\`empresa_id\`) REFERENCES \`empresas\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`turnos\` ADD CONSTRAINT \`FK_3db03ec6ba62996743b23a24b7e\` FOREIGN KEY (\`conductor_id\`) REFERENCES \`conductores\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`turnos\` ADD CONSTRAINT \`FK_321cdd32b08af8ecab080d49f04\` FOREIGN KEY (\`bus_id\`) REFERENCES \`buses\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`turnos\` ADD CONSTRAINT \`FK_33b2097beae7b89c0eb3bf87cc6\` FOREIGN KEY (\`empresa_id\`) REFERENCES \`empresas\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`turnos\` DROP FOREIGN KEY \`FK_33b2097beae7b89c0eb3bf87cc6\``);
        await queryRunner.query(`ALTER TABLE \`turnos\` DROP FOREIGN KEY \`FK_321cdd32b08af8ecab080d49f04\``);
        await queryRunner.query(`ALTER TABLE \`turnos\` DROP FOREIGN KEY \`FK_3db03ec6ba62996743b23a24b7e\``);
        await queryRunner.query(`ALTER TABLE \`conductores\` DROP FOREIGN KEY \`FK_070ef78ae19c573994f6a55e7e8\``);
        await queryRunner.query(`ALTER TABLE \`conductores\` DROP FOREIGN KEY \`FK_bc0266d66cf1bb0692fe14a01c6\``);
        await queryRunner.query(`DROP INDEX \`IDX_b8182a95b443d383b237849cb4\` ON \`turnos\``);
        await queryRunner.query(`DROP TABLE \`turnos\``);
        await queryRunner.query(`DROP INDEX \`REL_bc0266d66cf1bb0692fe14a01c\` ON \`conductores\``);
        await queryRunner.query(`DROP INDEX \`IDX_2580efaec82bc9f8e41d339ba8\` ON \`conductores\``);
        await queryRunner.query(`DROP INDEX \`IDX_0a995dcd9f4766fbc2a00622c1\` ON \`conductores\``);
        await queryRunner.query(`DROP TABLE \`conductores\``);
        await queryRunner.query(`DROP INDEX \`IDX_6019651944f62d09f56ff66f60\` ON \`personas\``);
        await queryRunner.query(`DROP INDEX \`IDX_8636062e926a684e8e3a58d50a\` ON \`personas\``);
        await queryRunner.query(`DROP INDEX \`IDX_1f10bd37897faa652245da4fa0\` ON \`personas\``);
        await queryRunner.query(`DROP TABLE \`personas\``);
    }

}
