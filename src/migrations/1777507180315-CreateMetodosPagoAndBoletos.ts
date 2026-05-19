import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateMetodosPagoAndBoletos1777507180315 implements MigrationInterface {
    name = 'CreateMetodosPagoAndBoletos1777507180315'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`metodos_pago_ciudadano\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(30) NOT NULL, \`saldo\` decimal(12,2) NOT NULL DEFAULT '0.00', \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`ciudadano_id\` int NOT NULL, \`metodo_pago_id\` int NOT NULL, UNIQUE INDEX \`IDX_a13453ed2658480d9568700ca5\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`metodos_pago\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`nombre\` varchar(80) NOT NULL, \`tipo\` enum ('TARJETA_PREPAGADA', 'EFECTIVO', 'QR') NOT NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_7c0197e649606ae75851dd5d70\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`boletos\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(30) NOT NULL, \`estado\` enum ('ACTIVO', 'COMPLETADO', 'CANCELADO') NOT NULL DEFAULT 'ACTIVO', \`tarifa_aplicada\` decimal(10,2) NOT NULL, \`saldo_posterior_abordaje\` decimal(12,2) NULL, \`fecha_hora_abordaje\` timestamp NOT NULL, \`fecha_hora_descenso\` timestamp NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), \`ciudadano_id\` int NOT NULL, \`programacion_id\` int NOT NULL, \`metodo_pago_ciudadano_id\` int NOT NULL, \`paradero_abordaje_id\` int NOT NULL, \`paradero_descenso_id\` int NULL, UNIQUE INDEX \`IDX_ead0970fe0ae50c19bceec66ec\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`metodos_pago_ciudadano\` ADD CONSTRAINT \`FK_6ba1a4e7e5a41ad538ea80f63f6\` FOREIGN KEY (\`ciudadano_id\`) REFERENCES \`ciudadanos\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`metodos_pago_ciudadano\` ADD CONSTRAINT \`FK_bbe14de130dc5b277a69019f33f\` FOREIGN KEY (\`metodo_pago_id\`) REFERENCES \`metodos_pago\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`boletos\` ADD CONSTRAINT \`FK_69150c39e62d07612ef23223a1b\` FOREIGN KEY (\`ciudadano_id\`) REFERENCES \`ciudadanos\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`boletos\` ADD CONSTRAINT \`FK_365ae3b69628ff0f5c5e24618e0\` FOREIGN KEY (\`programacion_id\`) REFERENCES \`programaciones\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`boletos\` ADD CONSTRAINT \`FK_6f5aa1215938293919cea39e9d4\` FOREIGN KEY (\`metodo_pago_ciudadano_id\`) REFERENCES \`metodos_pago_ciudadano\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`boletos\` ADD CONSTRAINT \`FK_d2a2fe9d49e3513d9b2d29b938f\` FOREIGN KEY (\`paradero_abordaje_id\`) REFERENCES \`paraderos\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`boletos\` ADD CONSTRAINT \`FK_9ec25d3123e49c5f2b74c7f68ad\` FOREIGN KEY (\`paradero_descenso_id\`) REFERENCES \`paraderos\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`boletos\` DROP FOREIGN KEY \`FK_9ec25d3123e49c5f2b74c7f68ad\``);
        await queryRunner.query(`ALTER TABLE \`boletos\` DROP FOREIGN KEY \`FK_d2a2fe9d49e3513d9b2d29b938f\``);
        await queryRunner.query(`ALTER TABLE \`boletos\` DROP FOREIGN KEY \`FK_6f5aa1215938293919cea39e9d4\``);
        await queryRunner.query(`ALTER TABLE \`boletos\` DROP FOREIGN KEY \`FK_365ae3b69628ff0f5c5e24618e0\``);
        await queryRunner.query(`ALTER TABLE \`boletos\` DROP FOREIGN KEY \`FK_69150c39e62d07612ef23223a1b\``);
        await queryRunner.query(`ALTER TABLE \`metodos_pago_ciudadano\` DROP FOREIGN KEY \`FK_bbe14de130dc5b277a69019f33f\``);
        await queryRunner.query(`ALTER TABLE \`metodos_pago_ciudadano\` DROP FOREIGN KEY \`FK_6ba1a4e7e5a41ad538ea80f63f6\``);
        await queryRunner.query(`DROP INDEX \`IDX_ead0970fe0ae50c19bceec66ec\` ON \`boletos\``);
        await queryRunner.query(`DROP TABLE \`boletos\``);
        await queryRunner.query(`DROP INDEX \`IDX_7c0197e649606ae75851dd5d70\` ON \`metodos_pago\``);
        await queryRunner.query(`DROP TABLE \`metodos_pago\``);
        await queryRunner.query(`DROP INDEX \`IDX_a13453ed2658480d9568700ca5\` ON \`metodos_pago_ciudadano\``);
        await queryRunner.query(`DROP TABLE \`metodos_pago_ciudadano\``);
    }

}
