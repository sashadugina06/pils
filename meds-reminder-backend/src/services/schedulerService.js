const cron = require('node-cron');
const { sendMedicationReminderEmail } = require('./emailService');

// Хранилище напоминаний (будет обновляться из роутера)
let remindersStore = [];

// Функция для установки хранилища напоминаний
function setRemindersStore(reminders) {
  remindersStore = reminders;
}

/**
 * Вычисляет время отправки уведомления на основе времени приёма и типа напоминания
 */
function calculateNotificationTime(reminderTime, reminderType) {
  if (!reminderType || reminderType === 'Не напоминать' || reminderType === '') {
    return null;
  }

  const [hours, minutes] = reminderTime.split(':').map(Number);
  const notificationDate = new Date();
  notificationDate.setHours(hours, minutes, 0, 0);

  // Вычитаем время напоминания
  if (reminderType === 'За 15 минут') {
    notificationDate.setMinutes(notificationDate.getMinutes() - 15);
  } else if (reminderType === 'За 30 минут') {
    notificationDate.setMinutes(notificationDate.getMinutes() - 30);
  } else if (reminderType === 'За 1 час') {
    notificationDate.setHours(notificationDate.getHours() - 1);
  } else if (reminderType === 'За 2 часа') {
    notificationDate.setHours(notificationDate.getHours() - 2);
  } else if (reminderType === 'В момент события') {
    // Отправляем в момент события
  } else {
    return null;
  }

  return notificationDate;
}

/**
 * Проверяет, нужно ли отправить уведомление для данного напоминания
 */
function shouldSendNotification(reminder) {
  // Проверяем, что есть email и напоминание настроено
  if (!reminder.userEmail || !reminder.reminder || reminder.reminder === 'Не напоминать' || reminder.reminder === '') {
    return false;
  }

  // Проверяем, что напоминание ещё не отправлено сегодня
  const today = new Date().toISOString().split('T')[0];
  if (reminder.lastNotificationDate === today) {
    return false;
  }

  // Проверяем, что дата напоминания сегодня
  const reminderDate = new Date(reminder.date + 'T00:00:00');
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);
  
  // Отправляем только для сегодняшних напоминаний
  if (reminderDate.getTime() !== todayDate.getTime()) {
    return false;
  }

  // Проверяем, что время отправки уже наступило
  const notificationTime = calculateNotificationTime(reminder.time, reminder.reminder);
  if (!notificationTime) {
    return false;
  }

  const now = new Date();
  const notificationDateTime = new Date();
  notificationDateTime.setFullYear(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  notificationDateTime.setHours(notificationTime.getHours(), notificationTime.getMinutes(), 0, 0);
  
  const timeDiff = notificationDateTime.getTime() - now.getTime();
  
  // Отправляем, если время наступило (с допуском ±1 минута)
  return timeDiff >= -60000 && timeDiff <= 60000;
}

/**
 * Отправляет уведомления для всех подходящих напоминаний
 */
async function sendScheduledNotifications() {
  const today = new Date().toISOString().split('T')[0];
  
  for (const reminder of remindersStore) {
    if (shouldSendNotification(reminder)) {
      try {
        await sendMedicationReminderEmail(reminder.userEmail, reminder);
        
        // Обновляем дату последней отправки (нужно обновить в основном хранилище)
        reminder.lastNotificationDate = today;
        
        console.log(`✅ Email уведомление отправлено для: ${reminder.name} на ${reminder.userEmail}`);
      } catch (error) {
        console.error(`❌ Ошибка отправки уведомления для ${reminder.name}:`, error.message);
      }
    }
  }
}

/**
 * Запускает планировщик задач
 */
function startScheduler() {
  // Проверяем каждую минуту, нужно ли отправить уведомления
  cron.schedule('* * * * *', () => {
    sendScheduledNotifications();
  });

  console.log('📅 Планировщик уведомлений запущен (проверка каждую минуту)');
}

module.exports = {
  setRemindersStore,
  startScheduler,
  sendScheduledNotifications,
};

