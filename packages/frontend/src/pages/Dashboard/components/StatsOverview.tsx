import React from 'react';
import { Transaction } from '../../../contexts/CreditsContext';

interface StatsOverviewProps {
  transactions: Transaction[];
}

const StatsOverview: React.FC<StatsOverviewProps> = ({ transactions }) => {
  const today = new Date().toDateString();
  const thisWeek = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const todayTransactions = transactions.filter((t) => new Date(t.date).toDateString() === today);

  const weekTransactions = transactions.filter((t) => new Date(t.date) >= thisWeek);

  const todayCredits = todayTransactions.reduce((sum, t) => sum + t.credits, 0);
  const weekCredits = weekTransactions.reduce((sum, t) => sum + t.credits, 0);
  const totalActivities = transactions.length;

  const stats = [
    {
      label: 'Today',
      value: todayCredits,
      icon: '☀️',
      description: 'Credits earned today',
    },
    {
      label: 'This Week',
      value: weekCredits,
      icon: '📅',
      description: 'Credits this week',
    },
    {
      label: 'Total Activities',
      value: totalActivities,
      icon: '⚡',
      description: 'Activities completed',
    },
    {
      label: 'Avg per Day',
      value:
        totalActivities > 0
          ? Math.round(
              transactions.reduce((sum, t) => sum + t.credits, 0) /
                Math.max(
                  1,
                  Math.ceil(
                    (Date.now() -
                      new Date(
                        transactions[transactions.length - 1]?.date || Date.now(),
                      ).getTime()) /
                      (24 * 60 * 60 * 1000),
                  ),
                ),
            )
          : 0,
      icon: '📊',
      description: 'Average credits daily',
    },
  ];

  return (
    <div className="stats-overview">
      <div className="stats-grid">
        {stats.map((stat, index) => (
          <div key={index} className="stat-card minecraft-card">
            <div className="stat-icon">{stat.icon}</div>
            <div className="stat-info">
              <div className="stat-value">{stat.value}</div>
              <div className="stat-label">{stat.label}</div>
              <div className="stat-description">{stat.description}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default StatsOverview;
