import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function POST(req: NextRequest) {
    try {
        const { image, reportName, period } = await req.json();

        if (!image) {
            return NextResponse.json({ message: 'Imagem do relatório não fornecida.' }, { status: 400 });
        }

        // 0. Read SMTP config
        const SMTP_HOST = process.env.SMTP_HOST || 'smtp.gmail.com';
        const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;
        const SMTP_USER = process.env.SMTP_USER;
        const SMTP_PASS = process.env.SMTP_PASS;
        const RECIPIENT = process.env.REPORT_RECIPIENT || 'plen.clean@gmail.com';

        if (!SMTP_USER || !SMTP_PASS) {
            return NextResponse.json({ message: 'SMTP não configurado no servidor.' }, { status: 500 });
        }

        // Prepare image buffer (removing the data:image/png;base64, prefix)
        const base64Data = image.replace(/^data:image\/\w+;base64,/, "");
        const buffer = Buffer.from(base64Data, 'base64');

        const transporter = nodemailer.createTransport({
            host: SMTP_HOST,
            port: SMTP_PORT,
            secure: false, // true for 465, false for other ports
            auth: {
                user: SMTP_USER,
                pass: SMTP_PASS,
            },
        });

        const now = new Date().toLocaleDateString('pt-BR');

        await transporter.sendMail({
            from: `"Logística TCL SEMP" <${SMTP_USER}>`,
            to: RECIPIENT,
            subject: `Relatório de ${reportName} - ${period} (${now})`,
            text: `Olá,\n\nSegue em anexo o relatório de ${reportName} referente ao período: ${period}.\n\nData do envio: ${now}\nSistema de Logística TCL SEMP`,
            html: `
                <div style="font-family: sans-serif; color: #333;">
                    <h2>Relatório de ${reportName}</h2>
                    <p>Período: <strong>${period}</strong></p>
                    <p>Data do envio: ${now}</p>
                    <hr />
                    <p>O print do relatório está anexado a este e-mail.</p>
                </div>
            `,
            attachments: [
                {
                    filename: `Relatorio_${reportName}_${period.replace(/\s+/g, '_')}.png`,
                    content: buffer,
                    contentType: 'image/png'
                },
            ],
        });

        return NextResponse.json({ message: 'Relatório enviado com sucesso para ' + RECIPIENT });
    } catch (error: any) {
        console.error('Email sending error:', error);
        return NextResponse.json({ message: 'Erro ao enviar e-mail: ' + error.message }, { status: 500 });
    }
}
