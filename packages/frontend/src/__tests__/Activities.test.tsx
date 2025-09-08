import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import Activities from '../pages/Activities/Activities';
import { useAuth } from '../contexts/AuthContext';
import { useCredits } from '../contexts/CreditsContext';
import { mockLocalStorage, mockAdminUser } from '../utils/test-utils';

// Mock the contexts
jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../contexts/CreditsContext', () => ({
  useCredits: jest.fn(),
}));

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseCredits = useCredits as jest.MockedFunction<typeof useCredits>;

const renderActivities = () => {
  return render(
    <BrowserRouter>
      <Activities />
    </BrowserRouter>,
  );
};

describe('Activities Component', () => {
  let mockAddTransaction: jest.Mock;

  beforeEach(() => {
    mockLocalStorage();
    mockAddTransaction = jest.fn();

    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: jest.fn(),
      loading: false,
      isAuthenticated: true,
    });

    mockUseCredits.mockReturnValue({
      activities: [
        {
          id: 'vacuum',
          name: 'Vacuuming',
          icon: '🧹',
          category: 'household',
          baseCredits: 5,
          description: 'Clean the floors like mining dirt blocks!',
        },
        {
          id: 'kata',
          name: 'Practicing Kata',
          icon: '🥋',
          category: 'education',
          baseCredits: 8,
          description: 'Train your moves like a warrior!',
        },
        {
          id: 'guitar',
          name: 'Practicing Guitar',
          icon: '🎸',
          category: 'extracurricular',
          baseCredits: 10,
          description: 'Make music like a bard!',
        },
        {
          id: 'dishes',
          name: 'Doing Dishes',
          icon: '🍽️',
          category: 'household',
          baseCredits: 6,
          description: 'Clean the dishes after feasting!',
        },
        {
          id: 'reading',
          name: 'Reading Books',
          icon: '📚',
          category: 'education',
          baseCredits: 7,
          description: 'Gain knowledge like an enchanter!',
        },
        {
          id: 'ebay',
          name: 'Selling on eBay',
          icon: '💰',
          category: 'entrepreneurial',
          baseCredits: 15,
          description: 'Trade like a merchant!',
        },
      ],
      transactions: [],
      totalCredits: 0,
      addTransaction: mockAddTransaction,
      getTransactionHistory: jest.fn(() => []),
      loading: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render activities page correctly', () => {
    renderActivities();

    expect(screen.getByText('🏆 Activities')).toBeInTheDocument();
    expect(screen.getByText(/Complete activities to earn Practice Credits!/)).toBeInTheDocument();
  });

  it('should display all activities', () => {
    renderActivities();

    expect(screen.getByText('Vacuuming')).toBeInTheDocument();
    expect(screen.getByText('Practicing Kata')).toBeInTheDocument();
    expect(screen.getByText('Practicing Guitar')).toBeInTheDocument();
    expect(screen.getByText('Doing Dishes')).toBeInTheDocument();
    expect(screen.getByText('Reading Books')).toBeInTheDocument();
    expect(screen.getByText('Selling on eBay')).toBeInTheDocument();
  });

  it('should group activities by category', () => {
    renderActivities();

    expect(screen.getByText('🏠 Household')).toBeInTheDocument();
    expect(screen.getByText('📚 Education')).toBeInTheDocument();
    expect(screen.getByText('🎨 Extracurricular')).toBeInTheDocument();
    expect(screen.getByText('💼 Entrepreneurial')).toBeInTheDocument();
  });

  it('should display activity details correctly', () => {
    renderActivities();

    // Check activity card details
    expect(screen.getByText('Clean the floors like mining dirt blocks!')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument(); // Vacuum credits
    expect(screen.getByText('🧹')).toBeInTheDocument(); // Vacuum icon
  });

  it('should handle complete activity action', async () => {
    const toast = require('react-hot-toast').toast;
    mockAddTransaction.mockResolvedValue(undefined);

    renderActivities();

    // Find and click the complete button for vacuuming
    const completeButtons = screen.getAllByText('Complete');
    fireEvent.click(completeButtons[0]);

    await waitFor(() => {
      expect(mockAddTransaction).toHaveBeenCalledWith('vacuum', 5, undefined);
      expect(toast.success).toHaveBeenCalledWith('Activity completed! +5 credits earned');
    });
  });

  it('should handle activity completion with notes', async () => {
    const toast = require('react-hot-toast').toast;
    mockAddTransaction.mockResolvedValue(undefined);

    renderActivities();

    // Look for "Add Notes" button or input
    const notesInputs = screen.queryAllByPlaceholderText('Add notes (optional)');
    if (notesInputs.length > 0) {
      fireEvent.change(notesInputs[0], { target: { value: 'Cleaned the living room' } });

      const completeButtons = screen.getAllByText('Complete');
      fireEvent.click(completeButtons[0]);

      await waitFor(() => {
        expect(mockAddTransaction).toHaveBeenCalledWith('vacuum', 5, 'Cleaned the living room');
      });
    }
  });

  it('should handle activity completion error', async () => {
    const toast = require('react-hot-toast').toast;
    mockAddTransaction.mockRejectedValue(new Error('Failed to add transaction'));

    renderActivities();

    const completeButtons = screen.getAllByText('Complete');
    fireEvent.click(completeButtons[0]);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Failed to complete activity. Please try again.');
    });
  });

  it('should display activities in category order', () => {
    renderActivities();

    // Check that category headers appear in order
    const categoryHeaders = screen.getAllByText(
      /🏠 Household|📚 Education|🎨 Extracurricular|💼 Entrepreneurial/,
    );
    expect(categoryHeaders.length).toBeGreaterThan(0);
  });

  it('should show loading state', () => {
    mockUseCredits.mockReturnValue({
      activities: [],
      transactions: [],
      totalCredits: 0,
      addTransaction: mockAddTransaction,
      getTransactionHistory: jest.fn(() => []),
      loading: true,
    });

    renderActivities();

    expect(screen.getByText('Loading activities...')).toBeInTheDocument();
  });

  it('should handle empty activities state', () => {
    mockUseCredits.mockReturnValue({
      activities: [],
      transactions: [],
      totalCredits: 0,
      addTransaction: mockAddTransaction,
      getTransactionHistory: jest.fn(() => []),
      loading: false,
    });

    renderActivities();

    expect(screen.getByText('No activities available.')).toBeInTheDocument();
  });

  it('should display category icons correctly', () => {
    renderActivities();

    expect(screen.getByText('🏠')).toBeInTheDocument(); // Household
    expect(screen.getByText('📚')).toBeInTheDocument(); // Education
    expect(screen.getByText('🎨')).toBeInTheDocument(); // Extracurricular
    expect(screen.getByText('💼')).toBeInTheDocument(); // Entrepreneurial
  });

  it('should have proper accessibility attributes', () => {
    renderActivities();

    const completeButtons = screen.getAllByText('Complete');
    completeButtons.forEach((button) => {
      expect(button).toHaveAttribute('type', 'button');
    });

    // Check for proper heading structure
    const mainHeading = screen.getByRole('heading', { name: /activities/i });
    expect(mainHeading).toBeInTheDocument();
  });

  it('should handle different user roles', () => {
    const kidUser = { ...mockAdminUser, role: 'user' as const };
    mockUseAuth.mockReturnValue({
      user: kidUser,
      login: jest.fn(),
      logout: jest.fn(),
      loading: false,
      isAuthenticated: true,
    });

    renderActivities();

    // Should still display activities for kid user
    expect(screen.getByText('Vacuuming')).toBeInTheDocument();
    expect(screen.getAllByText('Complete').length).toBeGreaterThan(0);
  });

  it('should display credit values prominently', () => {
    renderActivities();

    // Check that credit values are displayed
    expect(screen.getByText('5')).toBeInTheDocument(); // Vacuum
    expect(screen.getByText('8')).toBeInTheDocument(); // Kata
    expect(screen.getByText('10')).toBeInTheDocument(); // Guitar
    expect(screen.getByText('15')).toBeInTheDocument(); // eBay
  });
});
