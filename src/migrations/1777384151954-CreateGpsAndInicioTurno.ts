import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateGpsAndInicioTurno1777384151954 implements MigrationInterface {
    name = 'CreateGpsAndInicioTurno1777384151954'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`buses\` DROP FOREIGN KEY \`FK_45fbb665b161ccb9b63acb9904c\``);
        await queryRunner.query(`DROP INDEX \`FK_45fbb665b161ccb9b63acb9904c\` ON \`buses\``);
        await queryRunner.query(`CREATE TABLE \`gps\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`estado\` enum ('ACTIVO', 'INACTIVO') NOT NULL DEFAULT 'INACTIVO', \`tracking_activo\` tinyint NOT NULL DEFAULT 0, \`latitud_actual\` decimal(10,7) NULL, \`longitud_actual\` decimal(10,7) NULL, \`fecha_ultima_actualizacion\` timestamp NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`bus_id\` int NOT NULL, UNIQUE INDEX \`IDX_b653b69faba19abd7fc40cfded\` (\`codigo\`), UNIQUE INDEX \`REL_8f4db1f562e86ccd755281edc6\` (\`bus_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`gps\` ADD CONSTRAINT \`FK_8f4db1f562e86ccd755281edc60\` FOREIGN KEY (\`bus_id\`) REFERENCES \`buses\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`buses\` ADD CONSTRAINT \`FK_45fbb665b161ccb9b63acb9904c\` FOREIGN KEY (\`empresa_id\`) REFERENCES \`empresas\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`buses\` DROP FOREIGN KEY \`FK_45fbb665b161ccb9b63acb9904c\``);
        await queryRunner.query(`ALTER TABLE \`gps\` DROP FOREIGN KEY \`FK_8f4db1f562e86ccd755281edc60\``);
        await queryRunner.query(`DROP INDEX \`REL_8f4db1f562e86ccd755281edc6\` ON \`gps\``);
        await queryRunner.query(`DROP INDEX \`IDX_b653b69faba19abd7fc40cfded\` ON \`gps\``);
        await queryRunner.query(`DROP TABLE \`gps\``);
        await queryRunner.query(`CREATE INDEX \`FK_45fbb665b161ccb9b63acb9904c\` ON \`buses\` (\`empresa_id\`)`);
    }

}
