
const API_BASE_URL = (
  import.meta.env.VITE_TASKFLOW_API_URL ||
  'http://localhost:8787'
).replace(/\/+$/, '')

const DEFAULT_TIMEOUT = 5000

// Універсальна функція HTTP-запитів.
export async function apiRequest(path, options = {}) {
  const {
    timeout = DEFAULT_TIMEOUT,
    headers = {},
    ...fetchOptions
  } = options

  // Додаткове завдання №4.
  const controller = new AbortController()

  const timeoutId = setTimeout(() => {
    controller.abort()
  }, timeout)

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...fetchOptions,

      signal: controller.signal,

      headers: {
        Accept: 'application/json',

        ...(fetchOptions.body
          ? { 'Content-Type': 'application/json' }
          : {}),

        ...headers,
      },
    })

    const data = await response.json().catch((error) => {
      if (controller.signal.aborted) throw error
      return null
    })

    if (!response.ok) {
      const error = new Error(
        data?.message ||
        data?.error ||
        'Помилка API'
      )

      error.status = response.status
      error.details = data

      throw error
    }

    return data
  } catch (error) {
    if (controller.signal.aborted) {
      const timeoutError = new Error(
        `Перевищено час очікування відповіді API (${timeout} мс).`
      )

      timeoutError.code = 'TIMEOUT'
      throw timeoutError
    }

    if (error instanceof TypeError) {
      throw new Error(
        'Не вдалося підключитися до сервера TaskFlow API. Перевірте з’єднання та CORS.'
      )
    }

    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

// Перевірка доступності сервера.
export function getHealth(options = {}) {
  return apiRequest('/api/health', options)
}

// Отримання завдань із фільтрацією та пагінацією.
export function getTasks({
  status = '',
  search = '',
  priority = '',
  limit,
  offset,
  timeout = DEFAULT_TIMEOUT,
} = {}) {
  const params = new URLSearchParams()

  if (status) params.set('status', status)
  if (search) params.set('q', search)
  if (priority) params.set('priority', priority)

  if (limit !== undefined) {
    params.set('limit', String(limit))
  }

  if (offset !== undefined) {
    params.set('offset', String(offset))
  }

  const query = params.toString()

  return apiRequest(
    `/api/tasks${query ? `?${query}` : ''}`,
    { timeout }
  )
}

// Отримання одного завдання за ID.
export function getTask(id, options = {}) {
  return apiRequest(
    `/api/tasks/${encodeURIComponent(id)}`,
    options
  )
}

// Серверна валідація завдання.
export function validateTask(task, options = {}) {
  return apiRequest('/api/tasks/validate', {
    ...options,
    method: 'POST',
    body: JSON.stringify(task),
  })
}

// Додатковий маршрут серверної статистики.
export function getStats(options = {}) {
  return apiRequest('/api/stats', options)
}
