import React, { ReactElement } from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '../contexts/AuthContext';
import { CreditsProvider } from '../contexts/CreditsContext';

// Custom render function that includes providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CreditsProvider>
          {children}
        </CreditsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) => render(ui, { wrapper: AllTheProviders, ...options });

export * from '@testing-library/react';
export { customRender as render };

// Mock user data for tests
export const mockAdminUser = {
  id: '1',
  name: 'Admin Parent',
  email: 'admin@test.com',
  role: 'admin' as const,
};

export const mockKidUser = {
  id: '2',
  name: 'Practice Kid',
  email: 'kid@test.com',
  role: 'user' as const,
};

export const mockTransactions = [
  {
    id: '1',
    activityId: 'vacuum',
    activityName: 'Vacuuming',
    credits: 5,
    date: new Date().toISOString(),
    userId: '2',
    notes: 'Living room and bedroom'
  },
  {
    id: '2',
    activityId: 'guitar',
    activityName: 'Practicing Guitar',
    credits: 10,
    date: new Date(Date.now() - 86400000).toISOString(), // Yesterday
    userId: '2',
  },
  {
    id: '3',
    activityId: 'dishes',
    activityName: 'Doing Dishes',
    credits: 6,
    date: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
    userId: '2',
  }
];

// Helper function to mock localStorage
export const mockLocalStorage = (data: Record<string, string> = {}) => {
  const store = { ...data };
  
  jest.spyOn(Storage.prototype, 'getItem').mockImplementation((key) => store[key] || null);
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation((key, value) => {
    store[key] = value;
  });
  jest.spyOn(Storage.prototype, 'removeItem').mockImplementation((key) => {
    delete store[key];
  });
  jest.spyOn(Storage.prototype, 'clear').mockImplementation(() => {
    Object.keys(store).forEach(key => delete store[key]);
  });

  return store;
};

// Helper to wait for async updates
export const waitForAsync = () => new Promise(resolve => setTimeout(resolve, 0));
