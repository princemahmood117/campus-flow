import nodemailer from "nodemailer";
import { env } from "../config/env.js";

const transporter = env.SMTP_HOST
  ? nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
    })
  : null;

export const sendMail = async (opts: { to: string; subject: string; html: string }) => {
  if (!transporter) {
    console.log("\n📧 [DEV MAIL - SMTP not configured]");
    console.log(`To: ${opts.to}\nSubject: ${opts.subject}\n${opts.html}\n`);
    return;
  }
  await transporter.sendMail({ from: env.MAIL_FROM, ...opts });
};