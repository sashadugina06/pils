const express = require('express');
const cors = require('cors');
const morgan = require('morgan');

const healthRouter = require('./routers/health');
const remindersRouter = require('./routers/reminders');
const { startScheduler, setRemindersStore } = require('./services/schedulerService');

const app = express();
const PORT = process.env.PORT || 3000;

// Базовые middlewares
app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Корневой маршрут
app.get('/', (req, res) => {
  res.json({
    message: 'Meds Reminder API is running',
  });
});

// Health-check
app.use('/health', healthRouter);

// CRUD по напоминаниям
app.use('/api/reminders', remindersRouter);

// Экспортируем функцию для обновления хранилища напоминаний
app.set('updateRemindersStore', setRemindersStore);

// 404
app.use((req, res, next) => {
  res.status(404).json({
    error: 'Not found',
    path: req.originalUrl,
  });
});

// Обработка ошибок
app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// Запуск сервера
app.listen(PORT, () => {
  console.log(`Server is listening on http://localhost:${PORT}`);
  
  // Запускаем планировщик уведомлений
  startScheduler();
});
