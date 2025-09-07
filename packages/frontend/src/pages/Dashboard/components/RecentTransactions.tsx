import React from 'react';
import { Transaction } from '../../../contexts/CreditsContext';
import { format } from 'date-fns';

interface RecentTransactionsProps {
  transactions: Transaction[];
}

const RecentTransactions: React.FC<RecentTransactionsProps> = ({ transactions }) => {
  if (transactions.length === 0) {
    return (
      <div className="recent-transactions minecraft-card">
        <div className="empty-state">
          <div className="empty-icon">📜</div>
          <p>No recent activities yet!</p>
          <p className="empty-subtitle">Start completing activities to see them here.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="recent-transactions minecraft-card">
      <div className="transactions-list">
        {transactions.map((transaction) => (
          <div key={transaction.id} className="transaction-item">
            <div className="transaction-info">
              <div className="transaction-name">{transaction.activityName}</div>
              <div className="transaction-date">
                {format(new Date(transaction.date), 'MMM dd, HH:mm')}
              </div>
              {transaction.notes && (
                <div className="transaction-notes">{transaction.notes}</div>
              )}
            </div>
            <div className="transaction-credits">
              <span className="credits-icon">💎</span>
              <span className="credits-value">+{transaction.credits}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default RecentTransactions;
