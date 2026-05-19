import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateProgramaciones1777504425128 implements MigrationInterface {
    name = 'CreateProgramaciones1777504425128'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`programaciones\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`fecha_hora_salida\` timestamp NOT NULL, \`margen_tolerancia_minutos\` int NOT NULL DEFAULT '5', \`recurrente\` tinyint NOT NULL DEFAULT 0, \`tipo_recurrencia\` enum ('NINGUNA', 'LUNES_A_VIERNES', 'FINES_DE_SEMANA', 'DIARIA') NOT NULL DEFAULT 'NINGUNA', \`estado\` enum ('PROGRAMADO', 'CANCELADO', 'FINALIZADO') NOT NULL DEFAULT 'PROGRAMADO', \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`ruta_id\` int NOT NULL, \`bus_id\` int NOT NULL, \`turno_id\` int NOT NULL, \`empresa_id\` int NOT NULL, INDEX \`IDX_programaciones_bus_fecha\` (\`bus_id\`, \`fecha_hora_salida\`), UNIQUE INDEX \`IDX_6371a97ddbe929256e10639ef7\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`programaciones\` ADD CONSTRAINT \`FK_84ff5ccccc8d03befac42644d23\` FOREIGN KEY (\`ruta_id\`) REFERENCES \`rutas\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`programaciones\` ADD CONSTRAINT \`FK_268023a8b8d040f970ef1183716\` FOREIGN KEY (\`bus_id\`) REFERENCES \`buses\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`programaciones\` ADD CONSTRAINT \`FK_11022c7b26564490e8f6344cfa5\` FOREIGN KEY (\`turno_id\`) REFERENCES \`turnos\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`programaciones\` ADD CONSTRAINT \`FK_736091877649823cacff8abbc07\` FOREIGN KEY (\`empresa_id\`) REFERENCES \`empresas\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`programaciones\` DROP FOREIGN KEY \`FK_736091877649823cacff8abbc07\``);
        await queryRunner.query(`ALTER TABLE \`programaciones\` DROP FOREIGN KEY \`FK_11022c7b26564490e8f6344cfa5\``);
        await queryRunner.query(`ALTER TABLE \`programaciones\` DROP FOREIGN KEY \`FK_268023a8b8d040f970ef1183716\``);
        await queryRunner.query(`ALTER TABLE \`programaciones\` DROP FOREIGN KEY \`FK_84ff5ccccc8d03befac42644d23\``);
        await queryRunner.query(`DROP INDEX \`IDX_6371a97ddbe929256e10639ef7\` ON \`programaciones\``);
        await queryRunner.query(`DROP INDEX \`IDX_programaciones_bus_fecha\` ON \`programaciones\``);
        await queryRunner.query(`DROP TABLE \`programaciones\``);
    }

}
