import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateIncidentes1778195000000 implements MigrationInterface {
    name = 'CreateIncidentes1778195000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`incidentes\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`tipo\` enum ('MECANICO', 'ACCIDENTE', 'RETRASO', 'PROBLEMA_PASAJERO', 'OTRO') NOT NULL, \`gravedad\` enum ('BAJO', 'MEDIO', 'ALTO', 'CRITICO') NOT NULL, \`descripcion\` varchar(500) NULL, \`estado\` enum ('PENDIENTE', 'EN_REVISION', 'RESUELTO') NOT NULL DEFAULT 'PENDIENTE', \`comentario_seguimiento\` varchar(500) NULL, \`latitud\` decimal(10,7) NULL, \`longitud\` decimal(10,7) NULL, \`fecha_hora_reporte\` timestamp NOT NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`turno_id\` int NOT NULL, \`bus_id\` int NOT NULL, UNIQUE INDEX \`IDX_incidentes_codigo\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD CONSTRAINT \`FK_incidentes_turno_id\` FOREIGN KEY (\`turno_id\`) REFERENCES \`turnos\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`incidentes\` ADD CONSTRAINT \`FK_incidentes_bus_id\` FOREIGN KEY (\`bus_id\`) REFERENCES \`buses\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP FOREIGN KEY \`FK_incidentes_bus_id\``);
        await queryRunner.query(`ALTER TABLE \`incidentes\` DROP FOREIGN KEY \`FK_incidentes_turno_id\``);
        await queryRunner.query(`DROP INDEX \`IDX_incidentes_codigo\` ON \`incidentes\``);
        await queryRunner.query(`DROP TABLE \`incidentes\``);
    }

}
