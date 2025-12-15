// API сервис для работы с бекендом
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

class ApiService {
  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    }

    try {
      const response = await fetch(url, config)
      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`)
      }

      return data
    } catch (error) {
      console.error('API request failed:', error)
      throw error
    }
  }

  // Напоминания
  async getReminders() {
    return this.request('/api/reminders')
  }

  async getReminder(id) {
    return this.request(`/api/reminders/${id}`)
  }

  async createReminder(reminder) {
    return this.request('/api/reminders', {
      method: 'POST',
      body: JSON.stringify(reminder),
    })
  }

  async updateReminder(id, reminder) {
    return this.request(`/api/reminders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(reminder),
    })
  }

  async deleteReminder(id) {
    return this.request(`/api/reminders/${id}`, {
      method: 'DELETE',
    })
  }

  // Обновление статуса напоминания
  async updateReminderStatus(id, status) {
    return this.request(`/api/reminders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    })
  }

  // Отправка email уведомления
  async sendEmailNotification(reminderId, email) {
    return this.request('/api/reminders/send-email', {
      method: 'POST',
      body: JSON.stringify({ reminderId, email }),
    })
  }
}

export const apiService = new ApiService()

