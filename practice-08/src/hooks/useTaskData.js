import { useState, useEffect, useRef, useCallback } from 'react';

const EMPTY_SNAPSHOT = {
  tasks: [],
  categories: [],
  meta: { total: 0 },
};

export function useTaskData({ api, filters }) {
  const [snapshot, setSnapshot] = useState(EMPTY_SNAPSHOT);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [mutationError, setMutationError] = useState(null);
  const [pending, setPending] = useState(false);

  // Счётчик принудительного обновления
  const [refreshVersion, setRefreshVersion] = useState(0);

  // Служебные ссылки
  const mountedRef = useRef(false);
  const mutationRef = useRef(null);
  const readControllerRef = useRef(null);
  const currentReadIdRef = useRef(0);

  // Фильтры разбираются отдельно для зависимостей эффекта
  const q = filters.q;
  const completed = filters.completed;
  const priority = filters.priority;
  const categoryId = filters.categoryId;

  // Управление жизненным циклом компонента
  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      // Отмена текущей загрузки
      readControllerRef.current?.abort();

      // Отмена текущей мутации
      mutationRef.current?.controller.abort();
    };
  }, []);

  // Загрузка задач и категорий
  useEffect(() => {
    let active = true;

    const controller = new AbortController();
    const readId = ++currentReadIdRef.current;

    // Отменяем предыдущую загрузку
    readControllerRef.current?.abort();
    readControllerRef.current = controller;

    const currentFilters = {
      q,
      completed,
      priority,
      categoryId,
    };

    setStatus('loading');
    setError(null);

    async function load() {
      try {
        const result = await api.loadInitialData(
          currentFilters,
          { signal: controller.signal }
        );

        // Не принимаем устаревшие ответы
        if (
          !active ||
          !mountedRef.current ||
          controller.signal.aborted ||
          readId !== currentReadIdRef.current
        ) {
          return;
        }

        setSnapshot({
          tasks: result.tasks,
          categories: result.categories,
          meta: result.meta,
        });

        setStatus('ready');
        setError(null);
      } catch (err) {
        // Игнорируем отменённые и устаревшие запросы
        if (
          !active ||
          !mountedRef.current ||
          controller.signal.aborted ||
          readId !== currentReadIdRef.current
        ) {
          return;
        }

        setError(err);
        setStatus('error');
      }
    }

    void load();

    return () => {
      active = false;
      controller.abort();

      if (readControllerRef.current === controller) {
        readControllerRef.current = null;
      }
    };
  }, [
    api,
    q,
    completed,
    priority,
    categoryId,
    refreshVersion,
  ]);

  // Ручное обновление списка
  const refresh = useCallback(() => {
    if (!mountedRef.current) {
      return;
    }

    setRefreshVersion(previous => previous + 1);
  }, []);

  // Общая функция для операций изменения
  const runMutation = useCallback(async operation => {
    // Немедленная защита от двойного нажатия
    if (
      mutationRef.current ||
      !mountedRef.current
    ) {
      return false;
    }

    const controller = new AbortController();

    const mutation = {
      controller,
    };

    mutationRef.current = mutation;

    setPending(true);
    setMutationError(null);

    try {
      await operation({
        signal: controller.signal,
      });

      // Компонент мог размонтироваться во время запроса
      if (
        !mountedRef.current ||
        controller.signal.aborted ||
        mutationRef.current !== mutation
      ) {
        return false;
      }

      // Изменение подтверждено сервером
      return true;
    } catch (err) {
      if (
        !mountedRef.current ||
        controller.signal.aborted ||
        mutationRef.current !== mutation
      ) {
        return false;
      }

      setMutationError(err);

      return false;
    } finally {
      if (mutationRef.current === mutation) {
        mutationRef.current = null;

        if (mountedRef.current) {
          setPending(false);
        }
      }
    }
  }, []);

  // Создание или редактирование
  const saveTask = useCallback(async (id, value) => {
    const saved = await runMutation(({ signal }) => {
      if (id === null) {
        return api.createTask(value, { signal });
      }

      return api.updateTask(id, value, { signal });
    });

    if (saved && mountedRef.current) {
      refresh();
    }

    return saved;
  }, [api, runMutation, refresh]);

  // Переключение статуса
  const toggleTask = useCallback(async task => {
    const saved = await runMutation(({ signal }) => {
      return api.setTaskCompleted(
        task.id,
        !task.completed,
        { signal }
      );
    });

    if (saved && mountedRef.current) {
      refresh();
    }

    return saved;
  }, [api, runMutation, refresh]);

  // Удаление
  const deleteTask = useCallback(async id => {
    const saved = await runMutation(({ signal }) => {
      return api.deleteTask(id, { signal });
    });

    if (saved && mountedRef.current) {
      refresh();
    }

    return saved;
  }, [api, runMutation, refresh]);

  // Восстановление исходного набора
  const resetData = useCallback(async () => {
    const saved = await runMutation(({ signal }) => {
      return api.resetDemoData({ signal });
    });

    if (saved && mountedRef.current) {
      refresh();
    }

    return saved;
  }, [api, runMutation, refresh]);

  return {
    snapshot,
    status,
    error,
    mutationError,
    pending,
    refresh,
    saveTask,
    toggleTask,
    deleteTask,
    resetData,
  };
}