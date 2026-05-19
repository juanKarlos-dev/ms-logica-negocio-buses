import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateRutasAndRutasParaderos1777400000000 implements MigrationInterface {
    name = 'CreateRutasAndRutasParaderos1777400000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`rutas\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`nombre\` varchar(100) NOT NULL, \`descripcion\` varchar(255) NOT NULL, \`tarifa\` decimal(10,2) NOT NULL, \`tiempo_estimado_total_minutos\` int NOT NULL DEFAULT 0, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_rutas_codigo\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`rutas_paraderos\` (\`id\` int NOT NULL AUTO_INCREMENT, \`orden\` int NOT NULL, \`distancia_desde_anterior_metros\` decimal(10,2) NOT NULL, \`tiempo_estimado_desde_anterior_minutos\` int NOT NULL, \`ruta_id\` int NOT NULL, \`paradero_id\` int NOT NULL, UNIQUE INDEX \`UQ_ruta_paradero_orden\` (\`ruta_id\`, \`orden\`), UNIQUE INDEX \`UQ_ruta_paradero_paradero\` (\`ruta_id\`, \`paradero_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`rutas_paraderos\` ADD CONSTRAINT \`FK_rutas_paraderos_ruta_id\` FOREIGN KEY (\`ruta_id\`) REFERENCES \`rutas\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`rutas_paraderos\` ADD CONSTRAINT \`FK_rutas_paraderos_paradero_id\` FOREIGN KEY (\`paradero_id\`) REFERENCES \`paraderos\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`rutas_paraderos\` DROP FOREIGN KEY \`FK_rutas_paraderos_paradero_id\``);
        await queryRunner.query(`ALTER TABLE \`rutas_paraderos\` DROP FOREIGN KEY \`FK_rutas_paraderos_ruta_id\``);
        await queryRunner.query(`DROP INDEX \`UQ_ruta_paradero_paradero\` ON \`rutas_paraderos\``);
        await queryRunner.query(`DROP INDEX \`UQ_ruta_paradero_orden\` ON \`rutas_paraderos\``);
        await queryRunner.query(`DROP TABLE \`rutas_paraderos\``);
        await queryRunner.query(`DROP INDEX \`IDX_rutas_codigo\` ON \`rutas\``);
        await queryRunner.query(`DROP TABLE \`rutas\``);
    }

}
