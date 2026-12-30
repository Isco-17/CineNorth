import nodemailer from 'nodemailer'

const hasSmtp =
  process.env.SMTP_HOST &&
  process.env.SMTP_USER &&
  process.env.SMTP_PASS &&
  !String(process.env.SMTP_PASS).startsWith('<')

const transporter = hasSmtp
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT ?? 587),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    })
  : null

export async function sendInquiryNotification(inquiry: {
  name: string
  email?: string | null
  phone?: string | null
  projectType?: string | null
  message: string
}): Promise<void> {
  const adminEmail = process.env.ADMIN_EMAIL

  if (!transporter || !adminEmail) {
    // Dev fallback — print to console so nothing is silently lost
    console.log('\n[email] SMTP not configured — inquiry notification (console only):')
    console.log(`  From : ${inquiry.name} <${inquiry.email ?? 'no email'}>`)
    if (inquiry.phone) console.log(`  Phone: ${inquiry.phone}`)
    if (inquiry.projectType) console.log(`  Project: ${inquiry.projectType}`)
    console.log(`  Message: ${inquiry.message}\n`)
    return
  }

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: adminEmail,
    subject: `New inquiry from ${inquiry.name}`,
    text: [
      `Name: ${inquiry.name}`,
      inquiry.email ? `Email: ${inquiry.email}` : '',
      inquiry.phone ? `Phone: ${inquiry.phone}` : '',
      inquiry.projectType ? `Project: ${inquiry.projectType}` : '',
      `\nMessage:\n${inquiry.message}`,
    ]
      .filter(Boolean)
      .join('\n'),
    html: `
      <h2>New inquiry from ${inquiry.name}</h2>
      ${inquiry.email ? `<p><strong>Email:</strong> ${inquiry.email}</p>` : ''}
      ${inquiry.phone ? `<p><strong>Phone:</strong> ${inquiry.phone}</p>` : ''}
      ${inquiry.projectType ? `<p><strong>Project:</strong> ${inquiry.projectType}</p>` : ''}
      <p><strong>Message:</strong></p>
      <p>${inquiry.message.replace(/\n/g, '<br>')}</p>
    `,
  })
}
