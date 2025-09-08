import React, { useState } from 'react';
import {
  useActivities,
  useUserBalance,
  useDemoCredits,
  useSpendingCategories,
} from '../hooks/useApi';
import './ApiTest.css';

interface Activity {
  id: string;
  name: string;
  description: string;
  icon: string;
  base_credits: number;
  category: string;
}

interface SpendingCategory {
  id: string;
  name: string;
  description: string;
  icon: string;
}

interface Balance {
  totalEarned: number;
  totalSpent: number;
  currentBalance: number;
}

const ApiTest: React.FC = () => {
  const [selectedActivity, setSelectedActivity] = useState<string>('');
  const [creditsToAdd, setCreditsToAdd] = useState<number>(10);
  const [message, setMessage] = useState<string>('');

  // API hooks
  const {
    data: activities,
    loading: activitiesLoading,
    error: activitiesError,
    refetch: refetchActivities,
  } = useActivities();
  const {
    data: balance,
    loading: balanceLoading,
    error: balanceError,
    refetch: refetchBalance,
  } = useUserBalance();
  const {
    data: categories,
    loading: categoriesLoading,
    error: categoriesError,
  } = useSpendingCategories();
  const { addDemoCredits, loading: addingCredits, error: addCreditsError } = useDemoCredits();

  const handleAddCredits = async () => {
    if (!selectedActivity) {
      setMessage('Please select an activity first');
      return;
    }

    try {
      const result = await addDemoCredits(selectedActivity, creditsToAdd);
      setMessage(`Success! Added ${creditsToAdd} credits for ${selectedActivity}`);

      // Refetch balance to show updated credits
      refetchBalance();
    } catch (error) {
      setMessage(
        'Failed to add credits: ' + (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  };

  const testBackendConnection = async () => {
    try {
      const response = await fetch(process.env.REACT_APP_API_URL + '/health');
      const data = await response.json();
      setMessage('Backend connection successful: ' + JSON.stringify(data));
    } catch (error) {
      setMessage(
        'Backend connection failed: ' + (error instanceof Error ? error.message : 'Unknown error'),
      );
    }
  };

  return (
    <div className="api-test">
      <h1>🧪 Practice Credits API Test</h1>

      {/* Connection Test */}
      <div className="section">
        <h2>Backend Connection Test</h2>
        <button onClick={testBackendConnection}>Test Backend Connection</button>
        {message && (
          <div
            className={`message ${message.includes('successful') ? 'success' : message.includes('Failed') ? 'error' : ''}`}
          >
            {message}
          </div>
        )}
      </div>

      {/* Balance Display */}
      <div className="section">
        <h2>💰 Current Balance</h2>
        {balanceLoading ? (
          <div className="loading">Loading balance...</div>
        ) : balanceError ? (
          <div className="error">Error loading balance: {balanceError}</div>
        ) : balance ? (
          <div className="balance-display">
            <div className="balance-item">
              <span className="label">Total Earned:</span>
              <span className="value earned">{(balance as Balance).totalEarned} credits</span>
            </div>
            <div className="balance-item">
              <span className="label">Total Spent:</span>
              <span className="value spent">{(balance as Balance).totalSpent} credits</span>
            </div>
            <div className="balance-item current-balance">
              <span className="label">Current Balance:</span>
              <span className="value current">{(balance as Balance).currentBalance} credits</span>
            </div>
          </div>
        ) : (
          <div>No balance data available</div>
        )}
        <button onClick={refetchBalance}>Refresh Balance</button>
      </div>

      {/* Activities */}
      <div className="section">
        <h2>🏆 Available Activities</h2>
        {activitiesLoading ? (
          <div className="loading">Loading activities...</div>
        ) : activitiesError ? (
          <div className="error">Error loading activities: {activitiesError}</div>
        ) : activities ? (
          <div className="activities-grid">
            {(activities as Activity[]).map((activity) => (
              <div
                key={activity.id}
                className={`activity-card ${selectedActivity === activity.id ? 'selected' : ''}`}
                onClick={() => setSelectedActivity(activity.id)}
              >
                <div className="activity-icon">{activity.icon}</div>
                <div className="activity-name">{activity.name}</div>
                <div className="activity-description">{activity.description}</div>
                <div className="activity-credits">{activity.base_credits} credits</div>
                <div className="activity-category">{activity.category}</div>
              </div>
            ))}
          </div>
        ) : (
          <div>No activities available</div>
        )}
      </div>

      {/* Add Credits */}
      <div className="section">
        <h2>➕ Add Credits (Demo)</h2>
        <div className="add-credits-form">
          <div className="form-group">
            <label htmlFor="activity-select">Selected Activity:</label>
            <select
              id="activity-select"
              value={selectedActivity}
              onChange={(e) => setSelectedActivity(e.target.value)}
            >
              <>
                <option value="">Select an activity</option>
                {activities &&
                  (activities as Activity[]).map((activity) => (
                    <option key={activity.id} value={activity.id}>
                      {activity.icon} {activity.name} ({activity.base_credits} credits)
                    </option>
                  ))}
              </>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="credits-input">Credits to Add:</label>
            <input
              id="credits-input"
              type="number"
              value={creditsToAdd}
              onChange={(e) => setCreditsToAdd(parseInt(e.target.value) || 0)}
              min="1"
              max="100"
            />
          </div>

          <button
            onClick={handleAddCredits}
            disabled={addingCredits || !selectedActivity}
            className="add-credits-btn"
          >
            {addingCredits ? 'Adding Credits...' : 'Add Credits'}
          </button>

          {addCreditsError && <div className="error">Error: {addCreditsError}</div>}
        </div>
      </div>

      {/* Spending Categories */}
      <div className="section">
        <h2>💳 Spending Categories</h2>
        {categoriesLoading ? (
          <div className="loading">Loading categories...</div>
        ) : categoriesError ? (
          <div className="error">Error loading categories: {categoriesError}</div>
        ) : categories ? (
          <div className="categories-grid">
            {(categories as SpendingCategory[]).map((category) => (
              <div key={category.id} className="category-card">
                <div className="category-icon">{category.icon}</div>
                <div className="category-name">{category.name}</div>
                <div className="category-description">{category.description}</div>
              </div>
            ))}
          </div>
        ) : (
          <div>No categories available</div>
        )}
      </div>

      {/* API Status */}
      <div className="section">
        <h2>🔗 API Status</h2>
        <div className="api-status">
          <div className="status-item">
            <span className="label">Backend URL:</span>
            <span className="value">{process.env.REACT_APP_API_URL}</span>
          </div>
          <div className="status-item">
            <span className="label">API Base URL:</span>
            <span className="value">{process.env.REACT_APP_API_BASE_URL}</span>
          </div>
          <div className="status-item">
            <span className="label">Environment:</span>
            <span className="value">{process.env.NODE_ENV}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ApiTest;
