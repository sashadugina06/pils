const express = require('express');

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
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  reminders.push(newReminder);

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

  const { name, date, time, type, dosage, intake, reminder, daysPattern, dateEnd } = req.body;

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
    updatedAt: new Date().toISOString(),
  };

  reminders[index] = updated;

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

  res.json({
    message: 'Напоминание удалено',
    deleted,
  });
});

module.exports = router;
