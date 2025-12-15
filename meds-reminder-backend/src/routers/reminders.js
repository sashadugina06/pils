const express = require('express');
const { sendMedicationReminderEmail } = require('../services/emailService');
const { setRemindersStore } = require('../services/schedulerService');

const router = express.Router();

/**
 * Память сервера: здесь храним напоминания.
 * При перезапуске сервера массив очищается
 */
let reminders = [];
let nextId = 1;

/**
 * Базовая валидация тела запроса.
 * Обязательные поля: name (название лекарства), date (дата первого приёма), time (время).
 */
function validateReminderPayload(body) {
  const errors = [];

  if (!body.name || typeof body.name !== 'string' || body.name.trim() === '') {
    errors.push('Поле "name" (название лекарства) обязательно');
  }

  if (!body.date || typeof body.date !== 'string' || body.date.trim() === '') {
    errors.push('Поле "date" (дата начала) обязательно');
  } else {
    const d = new Date(body.date);
    if (Number.isNaN(d.getTime())) {
      errors.push('Поле "date" должно быть корректной датой в формате YYYY-MM-DD');
    }
  }

  if (!body.time || typeof body.time !== 'string' || body.time.trim() === '') {
    errors.push('Поле "time" (время приёма) обязательно');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * GET /api/reminders
 * Получить список всех напоминаний.
 */
router.get('/', (req, res) => {
  // Обновляем хранилище для планировщика
  setRemindersStore(reminders);
  res.json(reminders);
});

/**
 * GET /api/reminders/:id
 * Получить одно напоминание по id.
 */
router.get('/:id', (req, res) => {
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'id должен быть числом' });
  }

  const reminder = reminders.find((item) => item.id === id);

  if (!reminder) {
    return res.status(404).json({ error: 'Напоминание не найдено' });
  }

  res.json(reminder);
});

/**
 * POST /api/reminders
 * Создать новое напоминание.
 */
router.post('/', (req, res) => {
  const { isValid, errors } = validateReminderPayload(req.body);

  if (!isValid) {
    return res.status(400).json({ errors });
  }

  const { name, date, time, type, dosage, intake, reminder, daysPattern, dateEnd } = req.body;

  const newReminder = {
    id: nextId++,
    name,
    date,
    time,
    type: type || null,
    dosage: dosage || null,
    intake: intake || null,
    reminder: reminder || null,
    daysPattern: daysPattern || null,
    dateEnd: dateEnd || null,
    status: 'pending', // pending, taken, missed
    userEmail: req.body.userEmail || null, // Email пользователя для автоматических уведомлений
    lastNotificationDate: null, // Дата последней отправки уведомления
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  reminders.push(newReminder);
  
  // Обновляем хранилище для планировщика
  setRemindersStore(reminders);

  res.status(201).json(newReminder);
});

/**
 * PUT /api/reminders/:id
 * Полное обновление напоминания.
 */
router.put('/:id', (req, res) => {
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'id должен быть числом' });
  }

  const index = reminders.findIndex((item) => item.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Напоминание не найдено' });
  }

  const { isValid, errors } = validateReminderPayload(req.body);

  if (!isValid) {
    return res.status(400).json({ errors });
  }

  const { name, date, time, type, dosage, intake, reminder, daysPattern, dateEnd, userEmail } = req.body;

  const updated = {
    ...reminders[index],
    name,
    date,
    time,
    type: type || null,
    dosage: dosage || null,
    intake: intake || null,
    reminder: reminder || null,
    daysPattern: daysPattern || null,
    dateEnd: dateEnd || null,
    userEmail: userEmail !== undefined ? userEmail : reminders[index].userEmail, // Сохраняем email при обновлении
    updatedAt: new Date().toISOString(),
  };

  reminders[index] = updated;
  
  // Обновляем хранилище для планировщика
  setRemindersStore(reminders);

  res.json(updated);
});

/**
 * DELETE /api/reminders/:id
 * Удалить напоминание.
 */
router.delete('/:id', (req, res) => {
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'id должен быть числом' });
  }

  const index = reminders.findIndex((item) => item.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Напоминание не найдено' });
  }

  const deleted = reminders[index];

  reminders = reminders.filter((item) => item.id !== id);
  
  // Обновляем хранилище для планировщика
  setRemindersStore(reminders);

  res.json({
    message: 'Напоминание удалено',
    deleted,
  });
});

/**
 * PATCH /api/reminders/:id/status
 * Обновить статус напоминания (pending, taken, missed)
 */
router.patch('/:id/status', (req, res) => {
  const id = Number(req.params.id);

  if (Number.isNaN(id)) {
    return res.status(400).json({ error: 'id должен быть числом' });
  }

  const { status } = req.body;

  if (!status || !['pending', 'taken', 'missed'].includes(status)) {
    return res.status(400).json({ error: 'Статус должен быть: pending, taken или missed' });
  }

  const index = reminders.findIndex((item) => item.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Напоминание не найдено' });
  }

  reminders[index] = {
    ...reminders[index],
    status,
    updatedAt: new Date().toISOString(),
  };
  
  // Обновляем хранилище для планировщика
  setRemindersStore(reminders);

  res.json(reminders[index]);
});

/**
 * POST /api/reminders/send-email
 * Отправить email уведомление о приёме лекарства
 */
router.post('/send-email', async (req, res) => {
  try {
    const { reminderId, email } = req.body;

    if (!reminderId || !email) {
      return res.status(400).json({ error: 'reminderId и email обязательны' });
    }

    const reminder = reminders.find((item) => item.id === Number(reminderId));

    if (!reminder) {
      return res.status(404).json({ error: 'Напоминание не найдено' });
    }

    // Проверка формата email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Некорректный формат email' });
    }

    await sendMedicationReminderEmail(email, reminder);

    res.json({
      success: true,
      message: 'Email уведомление отправлено',
    });
  } catch (error) {
    console.error('Ошибка отправки email:', error);
    res.status(500).json({
      error: 'Ошибка при отправке email уведомления',
      details: error.message,
    });
  }
});

module.exports = router;
