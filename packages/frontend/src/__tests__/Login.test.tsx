import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import '@testing-library/jest-dom';
import Login from '../pages/Login/Login';
import { useAuth } from '../contexts/AuthContext';
import { mockLocalStorage } from '../utils/test-utils';

// Mock the AuthContext
jest.mock('../contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

const mockUseAuth = useAuth as jest.MockedFunction<typeof useAuth>;

// Mock react-hot-toast
jest.mock('react-hot-toast', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

const renderLogin = () => {
  return render(
    <BrowserRouter>
      <Login />
    </BrowserRouter>
  );
};

describe('Login Component', () => {
  let mockLogin: jest.Mock;
  
  beforeEach(() => {
    mockLocalStorage();
    mockLogin = jest.fn();
    
    mockUseAuth.mockReturnValue({
      user: null,
      login: mockLogin,
      logout: jest.fn(),
      loading: false,
      isAuthenticated: false,
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should render login form correctly', () => {
    renderLogin();

    expect(screen.getByRole('heading', { name: /practice credits/i })).toBeInTheDocument();
    expect(screen.getByText(/earn credits for completing activities/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/email/i)).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/password/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /log in/i })).toBeInTheDocument();
  });

  it('should display demo accounts section', () => {
    renderLogin();

    expect(screen.getByText(/demo accounts/i)).toBeInTheDocument();
    expect(screen.getByText(/admin@test\.com/)).toBeInTheDocument();
    expect(screen.getByText(/kid@test\.com/)).toBeInTheDocument();
    
    // Check for demo account buttons
    const loginButtons = screen.getAllByText(/log in/i);
    expect(loginButtons).toHaveLength(3); // Main login + 2 demo buttons
  });

  it('should handle form input changes', () => {
    renderLogin();

    const emailInput = screen.getByPlaceholderText(/email/i) as HTMLInputElement;
    const passwordInput = screen.getByPlaceholderText(/password/i) as HTMLInputElement;

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'testpass' } });

    expect(emailInput.value).toBe('test@example.com');
    expect(passwordInput.value).toBe('testpass');
  });

  it('should call login function on form submission', async () => {
    mockLogin.mockResolvedValue(undefined);
    renderLogin();

    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInput = screen.getByPlaceholderText(/password/i);
    const loginButton = screen.getByRole('button', { name: /log in/i });

    fireEvent.change(emailInput, { target: { value: 'test@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'testpass' } });
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('test@example.com', 'testpass');
    });
  });

  it('should prevent form submission with empty fields', async () => {
    renderLogin();

    const loginButton = screen.getByRole('button', { name: /log in/i });
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(mockLogin).not.toHaveBeenCalled();
    });
  });

  it('should handle admin demo login', async () => {
    mockLogin.mockResolvedValue(undefined);
    renderLogin();

    const adminButtons = screen.getAllByText(/log in/i);
    // Find the admin demo login button (should be the second one)
    const adminLoginButton = adminButtons[1];
    
    fireEvent.click(adminLoginButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('admin@test.com', 'admin');
    });
  });

  it('should handle kid demo login', async () => {
    mockLogin.mockResolvedValue(undefined);
    renderLogin();

    const loginButtons = screen.getAllByText(/log in/i);
    // Find the kid demo login button (should be the third one)
    const kidLoginButton = loginButtons[2];
    
    fireEvent.click(kidLoginButton);

    await waitFor(() => {
      expect(mockLogin).toHaveBeenCalledWith('kid@test.com', 'kid');
    });
  });

  it('should show loading state during authentication', () => {
    mockUseAuth.mockReturnValue({
      user: null,
      login: mockLogin,
      logout: jest.fn(),
      loading: true,
      isAuthenticated: false,
    });

    renderLogin();

    const loginButtons = screen.getAllByRole('button');
    loginButtons.forEach(button => {
      expect(button).toBeDisabled();
    });
  });

  it('should handle login error', async () => {
    const toast = require('react-hot-toast').toast;
    mockLogin.mockRejectedValue(new Error('Invalid credentials'));
    
    renderLogin();

    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInput = screen.getByPlaceholderText(/password/i);
    const loginButton = screen.getByRole('button', { name: /log in/i });

    fireEvent.change(emailInput, { target: { value: 'invalid@example.com' } });
    fireEvent.change(passwordInput, { target: { value: 'wrongpass' } });
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Login failed. Please try again.');
    });
  });

  it('should have proper form validation attributes', () => {
    renderLogin();

    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInput = screen.getByPlaceholderText(/password/i);

    expect(emailInput).toHaveAttribute('type', 'email');
    expect(emailInput).toHaveAttribute('required');
    expect(passwordInput).toHaveAttribute('type', 'password');
    expect(passwordInput).toHaveAttribute('required');
  });

  it('should have proper styling classes', () => {
    renderLogin();

    const container = screen.getByRole('main');
    expect(container).toHaveClass('login-page');

    const form = screen.getByRole('form');
    expect(form).toHaveClass('login-form');
    
    const heading = screen.getByRole('heading', { name: /practice credits/i });
    expect(heading).toHaveClass('title');
  });

  it('should handle demo account login errors', async () => {
    const toast = require('react-hot-toast').toast;
    mockLogin.mockRejectedValue(new Error('Demo login failed'));
    
    renderLogin();

    const loginButtons = screen.getAllByText(/log in/i);
    const adminLoginButton = loginButtons[1];
    
    fireEvent.click(adminLoginButton);

    await waitFor(() => {
      expect(toast.error).toHaveBeenCalledWith('Login failed. Please try again.');
    });
  });

  it('should render activity icons correctly', () => {
    renderLogin();

    // Check for activity emojis in the description
    expect(screen.getByText('🧹')).toBeInTheDocument(); // Vacuum
    expect(screen.getByText('🥋')).toBeInTheDocument(); // Kata
    expect(screen.getByText('🎸')).toBeInTheDocument(); // Guitar
    expect(screen.getByText('🍽️')).toBeInTheDocument(); // Dishes
  });

  it('should have accessible form labels', () => {
    renderLogin();

    const emailInput = screen.getByPlaceholderText(/email/i);
    const passwordInput = screen.getByPlaceholderText(/password/i);

    // Check that inputs have proper accessibility attributes
    expect(emailInput).toHaveAttribute('placeholder', 'Email');
    expect(passwordInput).toHaveAttribute('placeholder', 'Password');
    
    // Form should have proper structure for screen readers
    const form = screen.getByRole('form');
    expect(form).toBeInTheDocument();
  });
});
