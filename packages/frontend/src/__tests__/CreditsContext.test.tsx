import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { CreditsProvider, useCredits } from '../contexts/CreditsContext';
import { AuthProvider } from '../contexts/AuthContext';
import { mockLocalStorage, mockAdminUser, mockTransactions } from '../utils/test-utils';

// Test component to access CreditsContext
const TestCreditsComponent = () => {
  const { 
    activities, 
    transactions, 
    totalCredits, 
    addTransaction, 
    getTransactionHistory, 
    loading 
  } = useCredits();
  
  return (
    <div>
      <div data-testid="loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="total-credits">{totalCredits}</div>
      <div data-testid="activities-count">{activities.length}</div>
      <div data-testid="transactions-count">{transactions.length}</div>
      
      <div data-testid="activities-list">
        {activities.map(activity => (
          <div key={activity.id} data-testid={`activity-${activity.id}`}>
            {activity.name} - {activity.baseCredits} credits
          </div>
        ))}
      </div>
      
      <div data-testid="transactions-list">
        {getTransactionHistory().map(transaction => (
          <div key={transaction.id} data-testid={`transaction-${transaction.id}`}>
            {transaction.activityName} - {transaction.credits} credits
          </div>
        ))}
      </div>
      
      <button 
        data-testid="add-vacuum-transaction"
        onClick={() => addTransaction('vacuum', 5, 'Test cleaning')}
      >
        Add Vacuum Transaction
      </button>
      
      <button 
        data-testid="add-guitar-transaction"
        onClick={() => addTransaction('guitar', 10)}
      >
        Add Guitar Transaction
      </button>
    </div>
  );
};

// Wrapper component with auth context
const TestWrapper = ({ children, user = mockAdminUser }: { children: React.ReactNode; user?: any }) => {
  // Mock the AuthProvider to provide a user
  const MockAuthProvider = ({ children }: { children: React.ReactNode }) => {
    const mockAuthValue = {
      user,
      login: jest.fn(),
      logout: jest.fn(),
      loading: false,
      isAuthenticated: !!user,
    };
    
    // Mock the useAuth hook to return our mock values
    jest.spyOn(require('../contexts/AuthContext'), 'useAuth').mockReturnValue(mockAuthValue);
    
    return <div>{children}</div>;
  };

  return (
    <MockAuthProvider>
      <CreditsProvider>
        {children}
      </CreditsProvider>
    </MockAuthProvider>
  );
};

describe('CreditsContext', () => {
  let localStorageStore: Record<string, string>;

  beforeEach(() => {
    localStorageStore = mockLocalStorage();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render with initial state', () => {
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    expect(screen.getByTestId('total-credits')).toHaveTextContent('0');
    expect(screen.getByTestId('activities-count')).toHaveTextContent('9'); // Default activities
    expect(screen.getByTestId('transactions-count')).toHaveTextContent('0');
  });

  it('should load default activities correctly', () => {
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    // Check that default activities are loaded
    expect(screen.getByTestId('activity-vacuum')).toHaveTextContent('Vacuuming - 5 credits');
    expect(screen.getByTestId('activity-guitar')).toHaveTextContent('Practicing Guitar - 10 credits');
    expect(screen.getByTestId('activity-dishes')).toHaveTextContent('Doing Dishes - 6 credits');
    expect(screen.getByTestId('activity-kata')).toHaveTextContent('Practicing Kata - 8 credits');
    expect(screen.getByTestId('activity-laundry')).toHaveTextContent('Hanging Clothes - 4 credits');
    expect(screen.getByTestId('activity-ebay')).toHaveTextContent('Selling on eBay - 15 credits');
    expect(screen.getByTestId('activity-reading')).toHaveTextContent('Reading Books - 7 credits');
    expect(screen.getByTestId('activity-homework')).toHaveTextContent('Doing Homework - 12 credits');
    expect(screen.getByTestId('activity-exercise')).toHaveTextContent('Exercise - 8 credits');
  });

  it('should add transaction successfully', async () => {
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    const addButton = screen.getByTestId('add-vacuum-transaction');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    });

    expect(screen.getByTestId('total-credits')).toHaveTextContent('5');
    expect(screen.getByTestId('transactions-count')).toHaveTextContent('1');
  });

  it('should add multiple transactions and calculate total credits correctly', async () => {
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    // Add vacuum transaction (5 credits)
    const vacuumButton = screen.getByTestId('add-vacuum-transaction');
    fireEvent.click(vacuumButton);

    await waitFor(() => {
      expect(screen.getByTestId('total-credits')).toHaveTextContent('5');
    });

    // Add guitar transaction (10 credits)
    const guitarButton = screen.getByTestId('add-guitar-transaction');
    fireEvent.click(guitarButton);

    await waitFor(() => {
      expect(screen.getByTestId('total-credits')).toHaveTextContent('15');
    });

    expect(screen.getByTestId('transactions-count')).toHaveTextContent('2');
  });

  it('should handle transaction with notes', async () => {
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    const addButton = screen.getByTestId('add-vacuum-transaction');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByTestId('transactions-count')).toHaveTextContent('1');
    });

    // The transaction should be added and visible in the list
    expect(screen.getByText(/Vacuuming - 5 credits/)).toBeInTheDocument();
  });

  it('should handle invalid activity ID', async () => {
    const TestInvalidActivity = () => {
      const { addTransaction } = useCredits();
      return (
        <button 
          data-testid="invalid-activity"
          onClick={() => addTransaction('invalid-activity', 5)}
        >
          Add Invalid Activity
        </button>
      );
    };

    render(
      <TestWrapper>
        <div>
          <TestCreditsComponent />
          <TestInvalidActivity />
        </div>
      </TestWrapper>
    );

    const invalidButton = screen.getByTestId('invalid-activity');
    
    // Should handle the error gracefully
    fireEvent.click(invalidButton);
    
    await waitFor(() => {
      // Total credits should remain 0 since invalid activity shouldn't be added
      expect(screen.getByTestId('total-credits')).toHaveTextContent('0');
      expect(screen.getByTestId('transactions-count')).toHaveTextContent('0');
    });
  });

  it('should load transactions from localStorage', async () => {
    // Pre-populate localStorage with transactions
    localStorageStore[`transactions_${mockAdminUser.id}`] = JSON.stringify(mockTransactions);
    
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByTestId('transactions-count')).toHaveTextContent('3');
    });

    // Total should be sum of mock transactions (5 + 10 + 6 = 21)
    expect(screen.getByTestId('total-credits')).toHaveTextContent('21');
  });

  it('should save transactions to localStorage when added', async () => {
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    const addButton = screen.getByTestId('add-vacuum-transaction');
    fireEvent.click(addButton);

    await waitFor(() => {
      expect(screen.getByTestId('transactions-count')).toHaveTextContent('1');
    });

    // Check that transaction was saved to localStorage
    const savedTransactions = JSON.parse(localStorageStore[`transactions_${mockAdminUser.id}`]);
    expect(savedTransactions).toHaveLength(1);
    expect(savedTransactions[0].activityName).toBe('Vacuuming');
    expect(savedTransactions[0].credits).toBe(5);
  });

  it('should sort transactions by date in getTransactionHistory', async () => {
    // Add transactions with specific order
    localStorageStore[`transactions_${mockAdminUser.id}`] = JSON.stringify([
      {
        id: '1',
        activityId: 'vacuum',
        activityName: 'Vacuuming',
        credits: 5,
        date: '2024-01-01T00:00:00.000Z',
        userId: mockAdminUser.id,
      },
      {
        id: '2',
        activityId: 'guitar',
        activityName: 'Guitar',
        credits: 10,
        date: '2024-01-03T00:00:00.000Z', // Most recent
        userId: mockAdminUser.id,
      },
      {
        id: '3',
        activityId: 'dishes',
        activityName: 'Dishes',
        credits: 6,
        date: '2024-01-02T00:00:00.000Z',
        userId: mockAdminUser.id,
      }
    ]);

    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByTestId('transactions-count')).toHaveTextContent('3');
    });

    const transactionsList = screen.getByTestId('transactions-list');
    const transactionElements = transactionsList.querySelectorAll('[data-testid^="transaction-"]');
    
    // Should be sorted by date descending (most recent first)
    expect(transactionElements[0]).toHaveTextContent('Guitar - 10 credits');
    expect(transactionElements[1]).toHaveTextContent('Dishes - 6 credits');
    expect(transactionElements[2]).toHaveTextContent('Vacuuming - 5 credits');
  });

  it('should handle missing user gracefully', () => {
    render(
      <TestWrapper user={null}>
        <TestCreditsComponent />
      </TestWrapper>
    );

    expect(screen.getByTestId('total-credits')).toHaveTextContent('0');
    expect(screen.getByTestId('transactions-count')).toHaveTextContent('0');
  });

  it('should handle corrupted localStorage data', async () => {
    // Set invalid JSON in localStorage
    localStorageStore[`transactions_${mockAdminUser.id}`] = 'invalid-json-{';
    
    render(
      <TestWrapper>
        <TestCreditsComponent />
      </TestWrapper>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    });

    // Should fallback to empty state
    expect(screen.getByTestId('total-credits')).toHaveTextContent('0');
    expect(screen.getByTestId('transactions-count')).toHaveTextContent('0');
  });
});
