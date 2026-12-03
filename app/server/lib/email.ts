import { createTransport, type SendMailOptions } from 'nodemailer'
import { getServerEnv } from '../env.js'

/**
 * Envio de email de transacao (reset de senha, boas-vindas, etc).
 *
 * Configuracao via variaveis de ambiente do servidor (nunca VITE_*):
 * - SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, SMTP_FROM
 *
 * Se nenhuma delas estiver definida, o email e apenas logado no console
 * (modo desenvolvimento) para nao quebrar o fluxo quando o servidor nao
 * tem SMTP configurado ainda.
 */
export async function sendEmail(options: SendMailOptions): Promise<void> {
  const env = getServerEnv()
  const host = process.env.SMTP_HOST
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const from = process.env.SMTP_FROM || 'nao-responda@loja.local'

  if (!host || !user || !pass) {
    // Modo desenvolvimento sem SMTP: so grava no console. Em producao,
    // essas variaveis sao obrigatorias para o reset de senha funcionar.
    console.warn('[email] SMTP nao configurado. Email nao enviado. Conteudo:')
    console.warn('[email] To:', options.to)
    console.warn('[email] Subject:', options.subject)
    console.warn('[email] Body:', options.text || options.html)
    return
  }

  const transport = createTransport({ host, port, secure: port === 465, auth: { user, pass } })
  await transport.sendMail({ from, ...options })
}

/**
 * Monta o email de reset de senha.
 */
export function buildResetPasswordEmail(to: string, resetUrl: string): SendMailOptions {
  return {
    to,
    subject: 'Redefinir sua senha - Semi-Joias',
    text: `Ola!\n\nVoce solicitou a redefinicao de senha da sua conta na Semi-Joias.\n\nClique no link abaixo para criar uma nova senha:\n\n${resetUrl}\n\nO link expira em 1 hora. Se voce nao solicitou esta alteracao, ignore este email.\n\n---\nEquipe Semi-Joias`,
    html: `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
      <body style="font-family: system-ui, -apple-system, sans-serif; line-height: 1.6; color: #1a1a1a; margin: 0; padding: 0;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 600px; margin: 40px auto; padding: 20px;">
          <tr>
            <td align="center" style="padding-bottom: 30px;">
              <div style="width: 48px; height: 48px; background: #d4af37; border-radius: 12px; display: inline-flex; align-items: center; justify-content: center;">
                <span style="color: #0d0d0d; font-weight: bold; font-size: 24px;">J</span>
              </div>
            </td>
          </tr>
          <tr>
            <td>
              <h1 style="margin: 0 0 16px 0; font-size: 24px; color: #0d0d0d;">Redefinir sua senha</h1>
              <p style="margin: 0 0 24px 0; font-size: 16px; color: #555;">
                Voce solicitou a redefinicao de senha da sua conta na Semi-Joias.
              </p>
              <table width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="center" style="padding: 16px 0;">
                    <a href="${resetUrl}" style="display: inline-block; background: #d4af37; color: #0d0d0d; text-decoration: none; padding: 14px 28px; border-radius: 8px; font-weight: 600; font-size: 16px;">
                      Criar nova senha
                    </a>
                  </td>
                </tr>
              </table>
              <p style="margin: 24px 0 0 0; font-size: 14px; color: #888;">
                O link expira em 1 hora. Se voce nao solicitou esta alteracao, ignore este email.
              </p>
              <hr style="border: none; border-top: 1px solid #eee; margin: 24px 0 0 0;">
              <p style="margin: 0; font-size: 12px; color: #aaa;">Equipe Semi-Joias</p>
            </td>
          </tr>
        </table>
      </body>
      </html>
    `,
  }
}
