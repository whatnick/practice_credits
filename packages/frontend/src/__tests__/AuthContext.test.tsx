import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { mockLocalStorage, mockAdminUser, mockKidUser } from '../utils/test-utils';

// Test component to access AuthContext
const TestAuthComponent = () => {
  const { user, login, logout, loading, isAuthenticated } = useAuth();
  
  return (
    <div>
      <div data-testid="loading">{loading ? 'loading' : 'not-loading'}</div>
      <div data-testid="authenticated">{isAuthenticated ? 'authenticated' : 'not-authenticated'}</div>
      <div data-testid="user-name">{user?.name || 'no-user'}</div>
      <div data-testid="user-role">{user?.role || 'no-role'}</div>
      <button 
        data-testid="login-admin" 
        onClick={() => login('admin@test.com', 'admin')}
      >
        Login Admin
      </button>
      <button 
        data-testid="login-kid" 
        onClick={() => login('kid@test.com', 'kid')}
      >
        Login Kid
      </button>
      <button data-testid="logout" onClick={logout}>
        Logout
      </button>
    </div>
  );
};

describe('AuthContext', () => {
  let localStorageStore: Record<string, string>;

  beforeEach(() => {
    localStorageStore = mockLocalStorage();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('should render with initial unauthenticated state', () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    expect(screen.getByTestId('authenticated')).toHaveTextContent('not-authenticated');
    expect(screen.getByTestId('user-name')).toHaveTextContent('no-user');
    expect(screen.getByTestId('user-role')).toHaveTextContent('no-role');
  });

  it('should login admin user successfully', async () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    const loginButton = screen.getByTestId('login-admin');
    fireEvent.click(loginButton);

    // Wait for loading to finish
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Admin Parent');
    expect(screen.getByTestId('user-role')).toHaveTextContent('admin');
  });

  it('should login kid user successfully', async () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    const loginButton = screen.getByTestId('login-kid');
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Practice Kid');
    expect(screen.getByTestId('user-role')).toHaveTextContent('user');
  });

  it('should handle invalid login credentials', async () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    const TestInvalidLogin = () => {
      const { login } = useAuth();
      return (
        <button 
          data-testid="invalid-login"
          onClick={() => login('invalid@test.com', 'invalid')}
        >
          Invalid Login
        </button>
      );
    };

    render(<TestInvalidLogin />);
    const invalidLoginButton = screen.getByTestId('invalid-login');
    
    // This should throw an error (invalid credentials)
    await expect(async () => {
      fireEvent.click(invalidLoginButton);
      await waitFor(() => {
        expect(screen.getByTestId('authenticated')).toHaveTextContent('not-authenticated');
      });
    }).rejects.toThrow();
  });

  it('should logout user successfully', async () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    // First login
    const loginButton = screen.getByTestId('login-admin');
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('authenticated');
    });

    // Then logout
    const logoutButton = screen.getByTestId('logout');
    fireEvent.click(logoutButton);

    expect(screen.getByTestId('authenticated')).toHaveTextContent('not-authenticated');
    expect(screen.getByTestId('user-name')).toHaveTextContent('no-user');
  });

  it('should restore user from localStorage on initialization', async () => {
    // Pre-populate localStorage
    localStorageStore['practiceCreditsUser'] = JSON.stringify(mockAdminUser);
    
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    // Should automatically load user from localStorage
    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    });

    expect(screen.getByTestId('authenticated')).toHaveTextContent('authenticated');
    expect(screen.getByTestId('user-name')).toHaveTextContent('Admin Parent');
    expect(screen.getByTestId('user-role')).toHaveTextContent('admin');
  });

  it('should handle corrupted localStorage data gracefully', async () => {
    // Set invalid JSON in localStorage
    localStorageStore['practiceCreditsUser'] = 'invalid-json-{';
    
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading')).toHaveTextContent('not-loading');
    });

    // Should fallback to unauthenticated state
    expect(screen.getByTestId('authenticated')).toHaveTextContent('not-authenticated');
    expect(localStorageStore['practiceCreditsUser']).toBeUndefined(); // Should be cleared
  });

  it('should persist user data to localStorage on login', async () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    const loginButton = screen.getByTestId('login-kid');
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('authenticated');
    });

    const storedUser = JSON.parse(localStorageStore['practiceCreditsUser']);
    expect(storedUser.name).toBe('Practice Kid');
    expect(storedUser.role).toBe('user');
  });

  it('should clear localStorage on logout', async () => {
    render(
      <AuthProvider>
        <TestAuthComponent />
      </AuthProvider>
    );

    // Login first
    const loginButton = screen.getByTestId('login-admin');
    fireEvent.click(loginButton);

    await waitFor(() => {
      expect(screen.getByTestId('authenticated')).toHaveTextContent('authenticated');
    });

    expect(localStorageStore['practiceCreditsUser']).toBeDefined();

    // Logout
    const logoutButton = screen.getByTestId('logout');
    fireEvent.click(logoutButton);

    expect(localStorageStore['practiceCreditsUser']).toBeUndefined();
  });
});
