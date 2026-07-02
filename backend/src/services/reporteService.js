const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');
const pool = require('../config/conexion_db');

/**
 * Genera un archivo PDF con las estadísticas generales de ingresos de hoy
 */
const generarPdfIngresosHoy = async (
    outputPath,
    periodo = 'semana',
    tipoPersona = 'general',
    idRol = null
) => {
    return new Promise(async (resolve, reject) => {
        try {
            // Obtener las estadísticas usando los filtros seleccionados
            const estadisticas = await obtenerEstadisticas(
                periodo,
                tipoPersona,
                idRol
            );

            const fechaGeneracion = new Date();

            // 2. Crear el lienzo del PDF
            const doc = new PDFDocument({ margin: 40 });
            const writeStream = fs.createWriteStream(outputPath);
            doc.pipe(writeStream);

            // --- DISEÑO: ENCABEZADO CORPORATIVO ---
            doc.rect(0, 0, doc.page.width, 100).fill('#39A900'); // Franja Verde SENA
            doc.fillColor('#FFFFFF').fontSize(24).font('Helvetica-Bold').text('SENA - CONTROL DE ACCESO', 40, 25);
            doc.fontSize(12).font('Helvetica').text(`Reporte Operativo - Centro de Formación`, 40, 55);
            doc.text(`Fecha de Emisión: ${new Date().toLocaleDateString()}`, 40, 72, { align: 'right' });

            doc.moveDown(4);
            doc.fillColor('#333333');

            // --- DISEÑO: TARJETAS DE RESUMEN ---
            doc.fontSize(16).font('Helvetica-Bold').text('Resumen General de Operaciones', 40, 130);
            doc.rect(40, 155, 240, 60).lineWidth(1).stroke('#e6e6e6');
            doc.fontSize(11).font('Helvetica').fillColor('#878787').text('TOTAL INGRESOS', 55, 165);
            doc.fontSize(20).font('Helvetica-Bold').fillColor('#39A900').text(
                estadisticas.ingresosTrimestre.toString(),
                55,
                185
            );

            doc.rect(300, 155, 240, 60).lineWidth(1).stroke('#e6e6e6');
            doc.fontSize(11).font('Helvetica').fillColor('#878787').text('TOTAL SALIDAS', 315, 165);
            doc.fontSize(20).font('Helvetica-Bold').fillColor('#ff9800').text(
                estadisticas.salidasTrimestre.toString(),
                315,
                185
            );

            // ======================================================
            // RESUMEN DEL REPORTE
            // ======================================================

            let y = 250;

            doc
                .fillColor('#333333')
                .fontSize(16)
                .font('Helvetica-Bold')
                .text('Información del Reporte', 40, y);

            y += 35;

            const nombrePeriodo = {
                semana: 'Semana',
                mes: 'Mes',
                trimestre: 'Trimestre'
            };

            const nombreTipo = {
                general: 'General',
                aprendiz: 'Aprendices',
                instructor: 'Instructores',
                funcionario: 'Funcionarios',
                visitante: 'Visitantes'
            };

            doc.fontSize(11).font('Helvetica');

            doc.text(`Período consultado: ${nombrePeriodo[periodo]}`, 50, y);
            y += 20;

            doc.text(`Tipo de reporte: ${nombreTipo[tipoPersona]}`, 50, y);
            y += 20;

            doc.text(
                `Fecha de generación: ${fechaGeneracion.toLocaleDateString('es-CO')}`,
                50,
                y
            );
            y += 20;

            doc.text(
                `Hora de generación: ${fechaGeneracion.toLocaleTimeString('es-CO')}`,
                50,
                y
            );

            y += 40;

            doc
                .font('Helvetica-Bold')
                .fontSize(16)
                .text('Resumen del día', 40, y);

            y += 35;

            doc.font('Helvetica').fontSize(12);

            doc.text(
                `Aprendices: ${estadisticas.resumenHoy.aprendices}`,
                60,
                y
            );
            y += 22;

            doc.text(
                `Instructores: ${estadisticas.resumenHoy.instructores}`,
                60,
                y
            );
            y += 22;

            doc.text(
                `Funcionarios: ${estadisticas.resumenHoy.funcionarios}`,
                60,
                y
            );
            y += 22;

            doc.text(
                `Visitantes: ${estadisticas.resumenHoy.visitantes}`,
                60,
                y
            );

            y += 45;

            doc
                .fontSize(10)
                .fillColor('#666666')
                .text(
                    'Este documento fue generado automáticamente por el Sistema de Control de Acceso mediante Código QR.',
                    40,
                    y,
                    {
                        width: 500,
                        align: 'justify'
                    }
                );

            // Finalizar el render del PDF
            doc.end();

            writeStream.on('finish', () => resolve(outputPath));
            writeStream.on('error', (err) => reject(err));

        } catch (error) {
            reject(error);
        }
    });
};

const obtenerEstadisticas = async (
    periodo = 'semana',
    tipoPersona = 'general',
    idRol = null
) => {

    let filtroFecha = `
        DATE_SUB(
            CURDATE(),
            INTERVAL 7 DAY
        )
    `;

    if (periodo === 'mes') {

        filtroFecha = `
            DATE_SUB(
                CURDATE(),
                INTERVAL 1 MONTH
            )
        `;
    }

    if (periodo === 'trimestre') {

        filtroFecha = `
            DATE_SUB(
                CURDATE(),
                INTERVAL 3 MONTH
            )
        `;
    }

    let filtroTipo = '';

    if (tipoPersona === 'general') {

        if (idRol === 1) {

            filtroTipo =
                'AND p.tipo_persona IN (1,4)';

        }

        if (idRol === 4) {

            filtroTipo = '';

        }

    }

    if (tipoPersona === 'aprendiz') {

        filtroTipo =
            'AND p.tipo_persona = 1';

    }

    if (tipoPersona === 'instructor') {

        filtroTipo =
            'AND p.tipo_persona = 2';

    }

    if (tipoPersona === 'funcionario') {

        filtroTipo =
            'AND p.tipo_persona = 3';

    }

    if (tipoPersona === 'visitante') {

        filtroTipo =
            'AND p.tipo_persona = 4';

    }

    const [[totalActivos]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM personas p
            WHERE p.tipo_estado = 1
            ${filtroTipo}
        `);

    const [[ingresos]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE c.fecha_entrada >=
            ${filtroFecha}
            ${filtroTipo}
        `);

    const [[salidas]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE c.fecha_salida IS NOT NULL
            AND c.fecha_salida >=
            ${filtroFecha}
            ${filtroTipo}
        `);

    const [[promedioDiario]] =
        await pool.query(`
            SELECT ROUND(
                COUNT(*) / 30
            ) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE c.fecha_entrada >=
            ${filtroFecha}
            ${filtroTipo}
        `);

    const [[aprendicesHoy]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE DATE(c.fecha_entrada)
                = CURDATE()
            AND p.tipo_persona = 1
        `);

    const [[instructoresHoy]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE DATE(c.fecha_entrada)
                = CURDATE()
            AND p.tipo_persona = 2
        `);

    const [[funcionariosHoy]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE DATE(c.fecha_entrada)
                = CURDATE()
            AND p.tipo_persona = 3
        `);

    const [[visitantesHoy]] =
        await pool.query(`
            SELECT COUNT(*) AS total
            FROM control_acceso c
            INNER JOIN personas p
                ON p.id_persona =
                c.id_persona
            WHERE DATE(c.fecha_entrada)
                = CURDATE()
            AND p.tipo_persona = 4
        `);

    return {

        totalActivos:
            totalActivos.total,

        ingresosTrimestre:
            ingresos.total,

        salidasTrimestre:
            salidas.total,

        promedioDiario:
            promedioDiario.total,

        resumenHoy: {

            aprendices:
                aprendicesHoy.total,

            instructores:
                instructoresHoy.total,

            funcionarios:
                funcionariosHoy.total,

            visitantes:
                visitantesHoy.total
        }
    };
};

module.exports = {
    generarPdfIngresosHoy,
    obtenerEstadisticas
};