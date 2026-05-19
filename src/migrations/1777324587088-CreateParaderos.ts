import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateParaderos1777324587088 implements MigrationInterface {
    name = 'CreateParaderos1777324587088'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`paraderos\` (\`id\` int NOT NULL AUTO_INCREMENT, \`codigo\` varchar(20) NOT NULL, \`nombre\` varchar(100) NOT NULL, \`latitud\` decimal(10,7) NOT NULL, \`longitud\` decimal(10,7) NOT NULL, \`tipo\` enum ('PARADERO', 'ESTACION', 'TERMINAL') NOT NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`created_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updated_at\` timestamp(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_eda90d27c9c9e7c9f0dc2c7dc4\` (\`codigo\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_eda90d27c9c9e7c9f0dc2c7dc4\` ON \`paraderos\``);
        await queryRunner.query(`DROP TABLE \`paraderos\``);
    }

}
