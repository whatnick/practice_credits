// API Service for connecting frontend to backend
class ApiService {
  private baseURL: string;

  constructor() {
    this.baseURL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001/api';
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      credentials: 'include',
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Health check
  async checkHealth() {
    return this.request('/health');
  }

  // Activities
  async getActivities() {
    return this.request('/activities');
  }

  // Credits
  async addCredits(activityId: string, credits: number, notes?: string) {
    return this.request('/credits', {
      method: 'POST',
      body: JSON.stringify({
        activityId,
        credits,
        notes,
      }),
    });
  }

  async getUserBalance(userId?: string) {
    const endpoint = userId ? `/credits/balance/${userId}` : '/credits/balance';
    return this.request(endpoint);
  }

  async getUserTransactions(userId?: string, limit = 10, offset = 0) {
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
    });

    const endpoint = userId
      ? `/credits/transactions/${userId}?${params}`
      : `/credits/transactions?${params}`;

    return this.request(endpoint);
  }

  // Spending
  async getSpendingCategories() {
    return this.request('/spending/categories');
  }

  async createSpendingRequest(
    categoryId: string,
    credits: number | undefined,
    description: string,
    notes?: string,
  ) {
    return this.request('/spending', {
      method: 'POST',
      body: JSON.stringify({
        categoryId,
        credits,
        description,
        notes,
      }),
    });
  }

  async getUserSpendingRequests(userId?: string, limit = 10, offset = 0) {
    const params = new URLSearchParams({
      limit: limit.toString(),
      offset: offset.toString(),
    });

    const endpoint = userId ? `/spending/user/${userId}?${params}` : `/spending/user?${params}`;

    return this.request(endpoint);
  }

  async getSpendingRequestById(transactionId: string) {
    return this.request(`/spending/${transactionId}`);
  }

  // Admin endpoints
  async updateSpendingStatus(
    transactionId: string,
    status: 'approved' | 'rejected',
    notes?: string,
  ) {
    return this.request(`/spending/${transactionId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({
        status,
        notes,
      }),
    });
  }

  async getAdminOverview() {
    return this.request('/admin/overview');
  }

  async getAllUsers() {
    return this.request('/admin/users');
  }

  async updateUserRole(userId: string, role: 'admin' | 'user') {
    return this.request(`/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    });
  }

  async getSystemStats(days = 30) {
    return this.request(`/admin/stats?days=${days}`);
  }

  // Authentication
  async login() {
    // Redirect to Google OAuth
    window.location.href = `${this.baseURL}/auth/google`;
  }

  async logout() {
    return this.request('/auth/logout', {
      method: 'POST',
    });
  }

  async getCurrentUser() {
    return this.request('/auth/me');
  }

  async demoLogin(role: 'admin' | 'user' = 'user') {
    return this.request('/auth/demo-login', {
      method: 'POST',
      body: JSON.stringify({ role }),
    });
  }

  // Demo endpoints for testing
  async addDemoCredits(activityId: string, amount = 10) {
    return this.request('/credits/demo', {
      method: 'POST',
      body: JSON.stringify({
        activityId,
        amount,
      }),
    });
  }
}

export const apiService = new ApiService();
export default apiService;
