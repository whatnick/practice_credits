import React from 'react';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import Dashboard from '../pages/Dashboard/Dashboard';
import { useAuth } from '../contexts/AuthContext';
import { useCredits } from '../contexts/CreditsContext';
import { mockLocalStorage, mockAdminUser, mockKidUser } from '../utils/test-utils';

// Mock the contexts
jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('../contexts/CreditsContext', () => ({
  useCredits: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;
const mockUseCredits = useCredits as jest.MockedFunction<typeof useCredits>;

const renderDashboard = () => {
  return render(
    <BrowserRouter>
      <Dashboard />
    </BrowserRouter>,
  );
};

describe('Dashboard Component', () => {
  beforeEach(() => {
    mockLocalStorage();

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
          description: 'Clean the floors',
        },
        {
          id: 'guitar',
          name: 'Practicing Guitar',
          icon: '🎸',
          category: 'extracurricular',
          baseCredits: 10,
          description: 'Play guitar',
        },
        {
          id: 'dishes',
          name: 'Doing Dishes',
          icon: '🍽️',
          category: 'household',
          baseCredits: 6,
          description: 'Wash dishes',
        },
      ],
      transactions: [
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
          date: '2024-01-02T00:00:00.000Z',
          userId: mockAdminUser.id,
        },
      ],
      totalCredits: 15,
      addTransaction: jest.fn(),
      getTransactionHistory: jest.fn(() => [
        {
          id: '2',
          activityId: 'guitar',
          activityName: 'Guitar',
          credits: 10,
          date: '2024-01-02T00:00:00.000Z',
          userId: mockAdminUser.id,
        },
        {
          id: '1',
          activityId: 'vacuum',
          activityName: 'Vacuuming',
          credits: 5,
          date: '2024-01-01T00:00:00.000Z',
          userId: mockAdminUser.id,
        },
      ]),
      loading: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render welcome message with user name', () => {
    renderDashboard();

    expect(screen.getByText(`Welcome back, ${mockAdminUser.name}!`)).toBeInTheDocument();
  });

  it('should display current credits total', () => {
    renderDashboard();

    expect(screen.getByText('Total Credits')).toBeInTheDocument();
    expect(screen.getByText('15')).toBeInTheDocument();
  });

  it('should display stats overview', () => {
    renderDashboard();

    // Check for stats overview component
    expect(screen.getByText('Total Activities')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument(); // Number of transactions
  });

  it('should display quick activities section', () => {
    renderDashboard();

    expect(screen.getByText('⚡ Quick Activities')).toBeInTheDocument();
    expect(screen.getByText('Vacuuming')).toBeInTheDocument();
    expect(screen.getByText('Practicing Guitar')).toBeInTheDocument();
    expect(screen.getByText('Doing Dishes')).toBeInTheDocument();
  });

  it('should display recent activities section', () => {
    renderDashboard();

    expect(screen.getByText('📜 Recent Activities')).toBeInTheDocument();
    expect(screen.getByText('Guitar')).toBeInTheDocument();
    expect(screen.getByText('+10')).toBeInTheDocument();
    expect(screen.getByText('Vacuuming')).toBeInTheDocument();
    expect(screen.getByText('+5')).toBeInTheDocument();
  });

  it('should display achievements section', () => {
    renderDashboard();

    expect(screen.getByText("🏆 Today's Achievements")).toBeInTheDocument();
    expect(screen.getByText('First Activity')).toBeInTheDocument();
    expect(screen.getByText('On Fire')).toBeInTheDocument();
    expect(screen.getByText('Hard Worker')).toBeInTheDocument();
  });

  it('should handle user with no transactions', () => {
    mockUseCredits.mockReturnValue({
      activities: [],
      transactions: [],
      totalCredits: 0,
      addTransaction: jest.fn(),
      getTransactionHistory: jest.fn(() => []),
      loading: false,
    });

    renderDashboard();

    expect(screen.getByText('0')).toBeInTheDocument(); // Total credits
    expect(screen.getByText('Total Credits')).toBeInTheDocument();
  });

  it('should display loading state when credits are loading', () => {
    mockUseCredits.mockReturnValue({
      activities: [],
      transactions: [],
      totalCredits: 0,
      addTransaction: jest.fn(),
      getTransactionHistory: jest.fn(() => []),
      loading: true,
    });

    renderDashboard();

    // Should still render dashboard structure
    expect(screen.getByText('Total Credits')).toBeInTheDocument();
  });

  it('should work for kid user', () => {
    mockUseAuth.mockReturnValue({
      user: mockKidUser,
      login: jest.fn(),
      logout: jest.fn(),
      loading: false,
      isAuthenticated: true,
    });

    renderDashboard();

    expect(screen.getByText(`Welcome back, ${mockKidUser.name}!`)).toBeInTheDocument();
  });

  it('should limit top activities display to 6 items', () => {
    const manyActivities = Array.from({ length: 10 }, (_, i) => ({
      id: `activity-${i}`,
      name: `Activity ${i + 1}`,
      icon: '🔧',
      category: 'household' as const,
      baseCredits: 5,
      description: `Test activity ${i + 1}`,
    }));

    mockUseCredits.mockReturnValue({
      activities: manyActivities,
      transactions: [],
      totalCredits: 0,
      addTransaction: jest.fn(),
      getTransactionHistory: jest.fn(() => []),
      loading: false,
    });

    renderDashboard();

    // Should show only 6 activities (top activities)
    expect(screen.getByText('Activity 1')).toBeInTheDocument();
    expect(screen.getByText('Activity 6')).toBeInTheDocument();
    expect(screen.queryByText('Activity 7')).not.toBeInTheDocument();
  });

  it('should limit recent activities display to 5 items', () => {
    const manyTransactions = Array.from({ length: 10 }, (_, i) => ({
      id: `${i + 1}`,
      activityId: 'vacuum',
      activityName: `Transaction ${i + 1}`,
      credits: 5,
      date: new Date(2024, 0, i + 1).toISOString(),
      userId: mockAdminUser.id,
    }));

    mockUseCredits.mockReturnValue({
      activities: [],
      transactions: manyTransactions,
      totalCredits: 50,
      addTransaction: jest.fn(),
      getTransactionHistory: jest.fn(() => manyTransactions),
      loading: false,
    });

    renderDashboard();

    // Should show only first 5 transactions
    expect(screen.getByText('Transaction 1')).toBeInTheDocument();
    expect(screen.getByText('Transaction 5')).toBeInTheDocument();
    expect(screen.queryByText('Transaction 6')).not.toBeInTheDocument();
  });

  it('should format dates correctly in recent activities', () => {
    renderDashboard();

    // Should display transaction dates (format depends on implementation)
    const dateElements = screen.queryAllByText(/Jan \d{2}, \d{2}:\d{2}|\d{1,2}\/\d{1,2}\/\d{4}/);
    expect(dateElements.length).toBeGreaterThan(0);
  });

  it('should have proper styling classes', () => {
    renderDashboard();

    const dashboardContainer = screen
      .getByText(`Welcome back, ${mockAdminUser.name}!`)
      .closest('.dashboard-container');
    expect(dashboardContainer).toBeInTheDocument();

    const creditsOverview = screen.getByText('Total Credits').closest('.credits-overview');
    expect(creditsOverview).toBeInTheDocument();

    const quickActivities = screen.getByText('⚡ Quick Activities').closest('.activities-section');
    expect(quickActivities).toBeInTheDocument();
  });
});
