import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateCiudadanosDirecciones1777260964523 implements MigrationInterface {
    name = 'CreateCiudadanosDirecciones1777260964523'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`direcciones\` (\`id\` int NOT NULL AUTO_INCREMENT, \`ciudad\` varchar(100) NOT NULL, \`barrio\` varchar(100) NOT NULL, \`direccion_completa\` varchar(150) NOT NULL, \`referencia\` varchar(150) NULL, PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`ciudadanos\` (\`id\` int NOT NULL AUTO_INCREMENT, \`security_user_id\` varchar(255) NOT NULL, \`nombre\` varchar(100) NOT NULL, \`apellido\` varchar(100) NOT NULL, \`email\` varchar(150) NOT NULL, \`fecha_nacimiento\` date NULL, \`activo\` tinyint NOT NULL DEFAULT 1, \`direccion_id\` int NULL, UNIQUE INDEX \`IDX_25af6964e94b1e7908e94a1092\` (\`security_user_id\`), UNIQUE INDEX \`IDX_f68aabf49487572eadec907f7b\` (\`email\`), UNIQUE INDEX \`REL_6a8847447688148cfef1c38252\` (\`direccion_id\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` ADD CONSTRAINT \`FK_6a8847447688148cfef1c382522\` FOREIGN KEY (\`direccion_id\`) REFERENCES \`direcciones\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`ciudadanos\` DROP FOREIGN KEY \`FK_6a8847447688148cfef1c382522\``);
        await queryRunner.query(`DROP INDEX \`REL_6a8847447688148cfef1c38252\` ON \`ciudadanos\``);
        await queryRunner.query(`DROP INDEX \`IDX_f68aabf49487572eadec907f7b\` ON \`ciudadanos\``);
        await queryRunner.query(`DROP INDEX \`IDX_25af6964e94b1e7908e94a1092\` ON \`ciudadanos\``);
        await queryRunner.query(`DROP TABLE \`ciudadanos\``);
        await queryRunner.query(`DROP TABLE \`direcciones\``);
    }

}
