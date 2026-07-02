const db = require('../config/conexion_db');

const obtenerAsistenciaPorFichaYFecha = async (id_ficha, fecha) => {

    const sql = `
        SELECT
            p.id_persona,
            p.numero_documento,
            p.nombres,
            p.apellidos,

            MIN(c.fecha_entrada) AS fecha_entrada,

            MAX(c.fecha_salida) AS fecha_salida,

            SUM(
                CASE
                    WHEN c.fecha_salida IS NOT NULL
                    THEN TIMESTAMPDIFF(
                        MINUTE,
                        c.fecha_entrada,
                        c.fecha_salida
                    )
                    ELSE 0
                END
            ) AS minutos_permanencia

        FROM personas p

        LEFT JOIN control_acceso c
            ON p.id_persona = c.id_persona
            AND DATE(c.fecha_entrada) = ?

        WHERE
            p.tipo_persona = 1
            AND p.tipo_estado = 1
            AND p.id_ficha = ?

        GROUP BY
            p.id_persona,
            p.numero_documento,
            p.nombres,
            p.apellidos

        ORDER BY
            p.apellidos,
            p.nombres
    `;

    const [rows] = await db.execute(
        sql,
        [fecha, id_ficha]
    );

    return rows;
};

module.exports = {
    obtenerAsistenciaPorFichaYFecha
};