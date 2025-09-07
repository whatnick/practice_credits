import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';

export interface Activity {
  id: string;
  name: string;
  icon: string;
  baseCredits: number;
  category: 'household' | 'education' | 'extracurricular' | 'entrepreneurial';
  description: string;
}

export interface Transaction {
  id: string;
  activityId: string;
  activityName: string;
  credits: number;
  date: string;
  notes?: string;
  userId: string;
}

export interface CreditsContextType {
  activities: Activity[];
  transactions: Transaction[];
  totalCredits: number;
  addTransaction: (activityId: string, credits: number, notes?: string) => Promise<void>;
  getTransactionHistory: () => Transaction[];
  loading: boolean;
}

const CreditsContext = createContext<CreditsContextType | undefined>(undefined);

interface CreditsProviderProps {
  children: ReactNode;
}

// Default activities with Minecraft theme
const defaultActivities: Activity[] = [
  {
    id: 'vacuum',
    name: 'Vacuuming',
    icon: '🧹',
    baseCredits: 5,
    category: 'household',
    description: 'Clean the floors like mining dirt blocks!'
  },
  {
    id: 'kata',
    name: 'Practicing Kata',
    icon: '🥋',
    baseCredits: 8,
    category: 'extracurricular',
    description: 'Train your combat skills like fighting mobs!'
  },
  {
    id: 'guitar',
    name: 'Practicing Guitar',
    icon: '🎸',
    baseCredits: 10,
    category: 'extracurricular',
    description: 'Create music like note blocks in Minecraft!'
  },
  {
    id: 'dishes',
    name: 'Doing Dishes',
    icon: '🍽️',
    baseCredits: 6,
    category: 'household',
    description: 'Clean dishes like washing tools in a cauldron!'
  },
  {
    id: 'laundry',
    name: 'Hanging Clothes',
    icon: '👕',
    baseCredits: 4,
    category: 'household',
    description: 'Hang clothes like organizing your inventory!'
  },
  {
    id: 'ebay',
    name: 'Selling on eBay',
    icon: '💰',
    baseCredits: 15,
    category: 'entrepreneurial',
    description: 'Trade items like a villager merchant!'
  },
  {
    id: 'reading',
    name: 'Reading Books',
    icon: '📚',
    baseCredits: 7,
    category: 'education',
    description: 'Gain knowledge like enchanting books!'
  },
  {
    id: 'homework',
    name: 'Doing Homework',
    icon: '📝',
    baseCredits: 12,
    category: 'education',
    description: 'Complete tasks like finishing achievements!'
  },
  {
    id: 'exercise',
    name: 'Exercise',
    icon: '🏃‍♂️',
    baseCredits: 8,
    category: 'extracurricular',
    description: 'Stay fit like running from creepers!'
  }
];

export const CreditsProvider: React.FC<CreditsProviderProps> = ({ children }) => {
  const [activities] = useState<Activity[]>(defaultActivities);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();

  // Load transactions from localStorage
  useEffect(() => {
    if (user) {
      const storedTransactions = localStorage.getItem(`transactions_${user.id}`);
      if (storedTransactions) {
        try {
          setTransactions(JSON.parse(storedTransactions));
        } catch (error) {
          console.error('Error parsing stored transactions:', error);
        }
      }
    }
  }, [user]);

  // Save transactions to localStorage whenever they change
  useEffect(() => {
    if (user && transactions.length > 0) {
      localStorage.setItem(`transactions_${user.id}`, JSON.stringify(transactions));
    }
  }, [transactions, user]);

  const addTransaction = async (activityId: string, credits: number, notes?: string) => {
    if (!user) throw new Error('User must be logged in');
    
    setLoading(true);
    try {
      const activity = activities.find(a => a.id === activityId);
      if (!activity) throw new Error('Activity not found');

      const newTransaction: Transaction = {
        id: Date.now().toString(),
        activityId,
        activityName: activity.name,
        credits,
        date: new Date().toISOString(),
        notes,
        userId: user.id,
      };

      setTransactions(prev => [newTransaction, ...prev]);
    } catch (error) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const getTransactionHistory = () => {
    return transactions.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  };

  const totalCredits = transactions.reduce((sum, transaction) => sum + transaction.credits, 0);

  const value: CreditsContextType = {
    activities,
    transactions,
    totalCredits,
    addTransaction,
    getTransactionHistory,
    loading,
  };

  return (
    <CreditsContext.Provider value={value}>
      {children}
    </CreditsContext.Provider>
  );
};

export const useCredits = () => {
  const context = useContext(CreditsContext);
  if (context === undefined) {
    throw new Error('useCredits must be used within a CreditsProvider');
  }
  return context;
};
