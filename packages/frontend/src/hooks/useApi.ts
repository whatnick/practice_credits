import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../services/apiService';

// Generic API hook
export function useApi<T>(apiCall: () => Promise<any>, dependencies: any[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiCall();
      setData(result.data || result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  }, dependencies);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const refetch = useCallback(() => {
    fetchData();
  }, [fetchData]);

  return { data, loading, error, refetch };
}

// Specific API hooks
export function useActivities() {
  return useApi(() => apiService.getActivities());
}

export function useSpendingCategories() {
  return useApi(() => apiService.getSpendingCategories());
}

export function useUserBalance(userId?: string) {
  return useApi(() => apiService.getUserBalance(userId), [userId]);
}

export function useUserTransactions(userId?: string, limit = 10, offset = 0) {
  return useApi(
    () => apiService.getUserTransactions(userId, limit, offset),
    [userId, limit, offset],
  );
}

export function useUserSpendingRequests(userId?: string, limit = 10, offset = 0) {
  return useApi(
    () => apiService.getUserSpendingRequests(userId, limit, offset),
    [userId, limit, offset],
  );
}

// Actions hooks
export function useAddCredits() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addCredits = useCallback(async (activityId: string, credits: number, notes?: string) => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiService.addCredits(activityId, credits, notes);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add credits';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { addCredits, loading, error };
}

export function useCreateSpendingRequest() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createSpendingRequest = useCallback(
    async (categoryId: string, credits: number, description: string, notes?: string) => {
      try {
        setLoading(true);
        setError(null);
        const result = await apiService.createSpendingRequest(
          categoryId,
          credits,
          description,
          notes,
        );
        return result;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to create spending request';
        setError(errorMessage);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { createSpendingRequest, loading, error };
}

// Admin hooks
export function useAdminOverview() {
  return useApi(() => apiService.getAdminOverview());
}

export function useSystemStats(days = 30) {
  return useApi(() => apiService.getSystemStats(days), [days]);
}

export function useAllUsers() {
  return useApi(() => apiService.getAllUsers());
}

export function useUpdateSpendingStatus() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateStatus = useCallback(
    async (transactionId: string, status: 'approved' | 'rejected', notes?: string) => {
      try {
        setLoading(true);
        setError(null);
        const result = await apiService.updateSpendingStatus(transactionId, status, notes);
        return result;
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to update spending status';
        setError(errorMessage);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  return { updateStatus, loading, error };
}

// Demo hooks for testing
export function useDemoCredits() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addDemoCredits = useCallback(async (activityId: string, amount = 10) => {
    try {
      setLoading(true);
      setError(null);
      const result = await apiService.addDemoCredits(activityId, amount);
      return result;
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add demo credits';
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { addDemoCredits, loading, error };
}
