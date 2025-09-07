import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCredits } from '../../contexts/CreditsContext';
import ActivityCard from './components/ActivityCard';
import RecentTransactions from './components/RecentTransactions';
import StatsOverview from './components/StatsOverview';
import './Dashboard.css';

const Dashboard: React.FC = () => {
  const { user } = useAuth();
  const { activities, totalCredits, transactions } = useCredits();

  const topActivities = activities.slice(0, 6); // Show top 6 activities
  const recentTransactions = transactions.slice(0, 5); // Show 5 most recent

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1 className="dashboard-title">
          {getGreeting()}, {user?.name}! ⛏️
        </h1>
        <p className="dashboard-subtitle">
          Ready to earn some Practice Credits today?
        </p>
      </div>

      <div className="credits-overview">
        <div className="credits-display-large">
          <div className="credits-icon-large">💎</div>
          <div className="credits-info">
            <h2 className="credits-title">Total Credits</h2>
            <div className="credits-number-large">{totalCredits}</div>
            <p className="credits-subtitle">Keep up the great work!</p>
          </div>
        </div>
      </div>

      <StatsOverview transactions={transactions} />

      <div className="dashboard-grid">
        <div className="activities-section">
          <h2 className="section-title">
            ⚡ Quick Activities
          </h2>
          <div className="activities-grid">
            {topActivities.map((activity) => (
              <ActivityCard
                key={activity.id}
                activity={activity}
                isQuickAction={true}
              />
            ))}
          </div>
        </div>

        <div className="recent-section">
          <h2 className="section-title">
            📜 Recent Activities
          </h2>
          <RecentTransactions transactions={recentTransactions} />
        </div>
      </div>

      <div className="achievements-section">
        <h2 className="section-title">
          🏆 Today's Achievements
        </h2>
        <div className="achievements-grid">
          <div className="achievement-badge">
            <div className="achievement-icon">🌟</div>
            <div className="achievement-text">First Activity</div>
          </div>
          <div className="achievement-badge">
            <div className="achievement-icon">🔥</div>
            <div className="achievement-text">On Fire</div>
          </div>
          <div className="achievement-badge">
            <div className="achievement-icon">💪</div>
            <div className="achievement-text">Hard Worker</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
