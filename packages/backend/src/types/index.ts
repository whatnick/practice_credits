export interface User {
  id: string;
  googleId: string;
  email: string;
  name: string;
  avatar?: string | undefined;
  role: 'admin' | 'user';
  createdAt: Date;
  updatedAt: Date;
  lastLogin?: Date | undefined;
}

export interface Activity {
  id: string;
  name: string;
  description: string;
  icon: string;
  baseCredits: number;
  category: 'household' | 'education' | 'extracurricular' | 'entrepreneurial';
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreditTransaction {
  id: string;
  userId: string;
  activityId: string;
  activityName: string;
  credits: number;
  type: 'earn' | 'spend';
  description?: string | undefined;
  notes?: string | undefined;
  createdAt: Date;
  updatedAt: Date;
}

export interface SpendingCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SpendingTransaction {
  id: string;
  userId: string;
  categoryId: string;
  categoryName: string;
  credits: number;
  description: string;
  notes?: string | undefined;
  approvedBy?: string | undefined;
  approvedAt?: Date | undefined;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
  updatedAt: Date;
}

export interface UserBalance {
  userId: string;
  totalEarned: number;
  totalSpent: number;
  currentBalance: number;
  lastUpdated: Date;
}

export interface AuthSession {
  id: string;
  userId: string;
  token: string;
  expiresAt: Date;
  createdAt: Date;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp: Date;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Request types
export interface CreateCreditTransactionRequest {
  activityId: string;
  credits: number;
  notes?: string;
}

export interface CreateSpendingRequest {
  categoryId: string;
  credits?: number;
  description: string;
  notes?: string;
}

export interface UpdateSpendingStatusRequest {
  status: 'approved' | 'rejected';
  notes?: string;
  credits?: number; // optional admin override on approval (e.g., ebay)
}

// Extend Express Request and User types globally
declare global {
  namespace Express {
    interface Request {
      user?: User;
    }
    interface User {
      id: string;
      googleId: string;
      email: string;
      name: string;
      avatar?: string | undefined;
      role: 'admin' | 'user';
      createdAt: Date;
      updatedAt: Date;
      lastLogin?: Date | undefined;
    }
  }
}
