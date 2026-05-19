import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateEmpresasAndBuses1777344360043 implements MigrationInterface {
    name = 'CreateEmpresasAndBuses1777344360043'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`empresas\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`nombre\` varchar(120) NOT NULL, \`nit\` varchar(30) NOT NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_a923c59c702feccf195f9becc4\` (\`codigo\`), UNIQUE INDEX \`IDX_3815a71fa4034941beaf005118\` (\`nit\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`buses\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`placa\` varchar(15) NOT NULL, \`modelo\` varchar(80) NOT NULL, \`anio\` int NOT NULL, \`capacidad_maxima_pasajeros\` int NOT NULL, \`capacidad_sentados\` int NOT NULL, \`capacidad_parados\` int NOT NULL, \`estado\` enum ('OPERATIVO', 'MANTENIMIENTO', 'FUERA_DE_SERVICIO') NOT NULL, \`foto_url\` varchar(255) NULL, \`codigo_qr\` varchar(100) NOT NULL, \`disponible_para_programacion\` tinyint NOT NULL DEFAULT 1, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`empresa_id\` int NOT NULL, UNIQUE INDEX \`IDX_5f4f71bf2ddf6b7a5299737c50\` (\`codigo\`), UNIQUE INDEX \`IDX_e78e1b9df21315024e40a67d02\` (\`placa\`), UNIQUE INDEX \`IDX_3fc67df81ceeb3c4a2227d20b4\` (\`codigo_qr\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`buses\` ADD CONSTRAINT \`FK_45fbb665b161ccb9b63acb9904c\` FOREIGN KEY (\`empresa_id\`) REFERENCES \`empresas\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`buses\` DROP FOREIGN KEY \`FK_45fbb665b161ccb9b63acb9904c\``);
        await queryRunner.query(`DROP INDEX \`IDX_3fc67df81ceeb3c4a2227d20b4\` ON \`buses\``);
        await queryRunner.query(`DROP INDEX \`IDX_e78e1b9df21315024e40a67d02\` ON \`buses\``);
        await queryRunner.query(`DROP INDEX \`IDX_5f4f71bf2ddf6b7a5299737c50\` ON \`buses\``);
        await queryRunner.query(`DROP TABLE \`buses\``);
        await queryRunner.query(`DROP INDEX \`IDX_3815a71fa4034941beaf005118\` ON \`empresas\``);
        await queryRunner.query(`DROP INDEX \`IDX_a923c59c702feccf195f9becc4\` ON \`empresas\``);
        await queryRunner.query(`DROP TABLE \`empresas\``);
    }

}
