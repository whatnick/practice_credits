import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { BrowserRouter } from 'react-router-dom';
import Navbar from '../components/Navbar/Navbar';
import { useAuth } from '../contexts/AuthContext';
import { mockAdminUser, mockKidUser } from '../utils/test-utils';

// Mock the AuthContext
jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

const renderNavbar = () => {
  return render(
    <BrowserRouter>
      <Navbar />
    </BrowserRouter>,
  );
};

describe('Navbar Component', () => {
  let mockLogout: jest.Mock;

  beforeEach(() => {
    mockLogout = jest.fn();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render navigation links for authenticated user', () => {
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    expect(screen.getByText('Practice Credits')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Activities')).toBeInTheDocument();
    expect(screen.getByText('Leaderboard')).toBeInTheDocument();
    expect(screen.getByText('Profile')).toBeInTheDocument();
  });

  it('should display user name when authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    expect(screen.getByText(mockAdminUser.name)).toBeInTheDocument();
  });

  it('should show logout button for authenticated user', () => {
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    const logoutButton = screen.getByText('Logout');
    expect(logoutButton).toBeInTheDocument();
  });

  it('should handle logout when logout button is clicked', () => {
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    const logoutButton = screen.getByText('Logout');
    fireEvent.click(logoutButton);

    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it('should work for kid user', () => {
    mockUseAuth.mockReturnValue({
      user: mockKidUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    expect(screen.getByText(mockKidUser.name)).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Activities')).toBeInTheDocument();
  });

  it('should not render when user is not authenticated', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: false,
    });

    const { container } = renderNavbar();

    // Should not render navigation when not authenticated
    expect(container.firstChild).toBeNull();
  });

  it('should have proper navigation links', () => {
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    const dashboardLink = screen.getByRole('link', { name: /dashboard/i });
    expect(dashboardLink).toHaveAttribute('href', '/dashboard');

    const activitiesLink = screen.getByRole('link', { name: /activities/i });
    expect(activitiesLink).toHaveAttribute('href', '/activities');

    const leaderboardLink = screen.getByRole('link', { name: /leaderboard/i });
    expect(leaderboardLink).toHaveAttribute('href', '/leaderboard');

    const profileLink = screen.getByRole('link', { name: /profile/i });
    expect(profileLink).toHaveAttribute('href', '/profile');
  });

  it('should have proper styling classes', () => {
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    renderNavbar();

    const navbar = screen.getByRole('navigation');
    expect(navbar).toHaveClass('navbar');

    const brand = screen.getByText('Practice Credits');
    expect(brand).toHaveClass('navbar-brand');
  });

  it('should display loading state', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      login: jest.fn(),
      logout: mockLogout,
      loading: true,
      isAuthenticated: false,
    });

    const { container } = renderNavbar();

    // Should not render when loading
    expect(container.firstChild).toBeNull();
  });

  it('should handle user role differences', () => {
    // Test admin user
    mockUseAuth.mockReturnValue({
      user: mockAdminUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    const { rerender } = renderNavbar();

    expect(screen.getByText('Admin Parent')).toBeInTheDocument();

    // Test kid user
    mockUseAuth.mockReturnValue({
      user: mockKidUser,
      login: jest.fn(),
      logout: mockLogout,
      loading: false,
      isAuthenticated: true,
    });

    rerender(
      <BrowserRouter>
        <Navbar />
      </BrowserRouter>,
    );

    expect(screen.getByText('Practice Kid')).toBeInTheDocument();
  });
});
