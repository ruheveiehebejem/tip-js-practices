import { readConfig } from '../src/config.js';
import { createPool } from '../src/db.js';
import { buildListTasksQuery } from '../src/query-builders.js';

// Демонстрация подключения к PostgreSQL, выполнения SQL-запроса
// и вывода полученных из таблицы tasks записей.
async function showTasksFromDatabase() {
  const config = readConfig();
  const pool = createPool(config.connectionString);

  try {
    // 1. Проверяем подключение к базе данных.
    const connection = await pool.query('SELECT 1 AS connected');
    console.log('Подключение к PostgreSQL:', connection.rows[0].connected === 1 ? 'успешно' : 'ошибка');

    // 2. Формируем фильтр: только невыполненные задачи.
    const filters = {
      completed: false,
      priority: null,
      categoryId: null,
      q: '',
    };

    // 3. Динамически строим SQL-запрос.
    const query = buildListTasksQuery(filters);

    console.log('\nСгенерированный SQL:');
    console.log(query.text.trim());
    console.log('Параметры запроса:', query.values);

    // 4. Выполняем запрос в PostgreSQL.
    const result = await pool.query(query);

    // 5. Выводим строки, полученные из таблицы tasks.
    console.log('\nРезультат запроса — таблица tasks:');
    console.table(result.rows);
    console.log('Количество полученных задач:', result.rowCount);
  } catch (error) {
    console.error('Ошибка при работе с PostgreSQL:', error.message);
    process.exitCode = 1;
  } finally {
    // 6. Закрываем пул подключений.
    await pool.end();
    console.log('\nПул подключений закрыт.');
  }
}

await showTasksFromDatabase();
