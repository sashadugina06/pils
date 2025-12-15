const nodemailer = require('nodemailer');

// Настройка email транспорта
// Для продакшена используйте переменные окружения
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: process.env.SMTP_PORT || 587,
  secure: false, // true для 465, false для других портов
  auth: {
    user: process.env.SMTP_USER || '', // Ваш email
    pass: process.env.SMTP_PASS || '', // Пароль приложения или обычный пароль
  },
});

/**
 * Отправка email уведомления о приёме лекарства
 */
async function sendMedicationReminderEmail(email, reminder) {
  try {
    const mailOptions = {
      from: process.env.SMTP_USER || 'meds-reminder@example.com',
      to: email,
      subject: `Напоминание: принять ${reminder.name}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #2b61ff;">Напоминание о приёме лекарства</h2>
          <div style="background-color: #f5f5f5; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <p><strong>Лекарство:</strong> ${reminder.name}</p>
            <p><strong>Дата:</strong> ${reminder.date}</p>
            <p><strong>Время:</strong> ${reminder.time}</p>
            ${reminder.dosage ? `<p><strong>Дозировка:</strong> ${reminder.dosage}</p>` : ''}
            ${reminder.intake ? `<p><strong>Приём:</strong> ${reminder.intake}</p>` : ''}
          </div>
          <p style="color: #666;">Не забудьте принять лекарство вовремя!</p>
        </div>
      `,
      text: `
        Напоминание о приёме лекарства
        
        Лекарство: ${reminder.name}
        Дата: ${reminder.date}
        Время: ${reminder.time}
        ${reminder.dosage ? `Дозировка: ${reminder.dosage}` : ''}
        ${reminder.intake ? `Приём: ${reminder.intake}` : ''}
        
        Не забудьте принять лекарство вовремя!
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log('Email отправлен:', info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Ошибка отправки email:', error);
    throw error;
  }
}

module.exports = {
  sendMedicationReminderEmail,
};

