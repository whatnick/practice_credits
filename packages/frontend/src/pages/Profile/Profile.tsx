import React, { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { useCredits } from '../../contexts/CreditsContext';
import { format } from 'date-fns';
import './Profile.css';

const Profile: React.FC = () => {
  const { user } = useAuth();
  const { transactions, totalCredits } = useCredits();
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'achievements'>('overview');

  if (!user) return null;

  const totalActivities = transactions.length;
  const activitiesThisWeek = transactions.filter(t => 
    new Date(t.date) >= new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
  ).length;
  
  const averageCreditsPerActivity = totalActivities > 0 ? Math.round(totalCredits / totalActivities) : 0;
  
  const favoriteActivity = transactions.reduce((acc, transaction) => {
    acc[transaction.activityName] = (acc[transaction.activityName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const topActivity = Object.entries(favoriteActivity)
    .sort(([,a], [,b]) => b - a)[0]?.[0] || 'None yet';

  const tabs = [
    { id: 'overview', label: 'Overview', icon: '📊' },
    { id: 'history', label: 'History', icon: '📜' },
    { id: 'achievements', label: 'Badges', icon: '🏆' }
  ] as const;

  const achievements = [
    {
      id: 'first_activity',
      name: 'First Steps',
      description: 'Completed your first practice activity',
      icon: '🌟',
      earned: totalActivities > 0,
      earnedDate: transactions[transactions.length - 1]?.date
    },
    {
      id: 'five_activities',
      name: 'Getting Started',
      description: 'Completed 5 practice activities',
      icon: '⚡',
      earned: totalActivities >= 5,
      earnedDate: transactions[Math.max(0, transactions.length - 5)]?.date
    },
    {
      id: 'ten_activities',
      name: 'Practice Warrior',
      description: 'Completed 10 practice activities',
      icon: '⚔️',
      earned: totalActivities >= 10,
      earnedDate: transactions[Math.max(0, transactions.length - 10)]?.date
    },
    {
      id: 'fifty_credits',
      name: 'Credit Collector',
      description: 'Earned 50 total credits',
      icon: '💎',
      earned: totalCredits >= 50,
      earnedDate: totalCredits >= 50 ? new Date().toISOString() : undefined
    },
    {
      id: 'hundred_credits',
      name: 'Credit Master',
      description: 'Earned 100 total credits',
      icon: '👑',
      earned: totalCredits >= 100,
      earnedDate: totalCredits >= 100 ? new Date().toISOString() : undefined
    },
    {
      id: 'weekly_warrior',
      name: 'Weekly Warrior',
      description: 'Completed 5 activities this week',
      icon: '🔥',
      earned: activitiesThisWeek >= 5,
      earnedDate: activitiesThisWeek >= 5 ? new Date().toISOString() : undefined
    }
  ];

  const earnedAchievements = achievements.filter(a => a.earned);
  const lockedAchievements = achievements.filter(a => !a.earned);

  return (
    <div className="profile-container">
      {/* Profile Header */}
      <div className="profile-header minecraft-card">
        <div className="profile-avatar-section">
          <div className="profile-avatar">
            {user.role === 'admin' ? '👨‍💼' : '👶'}
          </div>
          <div className="profile-info">
            <h1 className="profile-name">{user.name}</h1>
            <div className="profile-role">
              {user.role === 'admin' ? (
                <span className="role-badge admin">👑 Admin Parent</span>
              ) : (
                <span className="role-badge user">⭐ Practice Kid</span>
              )}
            </div>
            <p className="profile-email">{user.email}</p>
          </div>
        </div>

        <div className="profile-stats-quick">
          <div className="quick-stat">
            <div className="quick-stat-icon">💎</div>
            <div className="quick-stat-value">{totalCredits}</div>
            <div className="quick-stat-label">Total Credits</div>
          </div>
          <div className="quick-stat">
            <div className="quick-stat-icon">⚡</div>
            <div className="quick-stat-value">{totalActivities}</div>
            <div className="quick-stat-label">Activities</div>
          </div>
          <div className="quick-stat">
            <div className="quick-stat-icon">🏆</div>
            <div className="quick-stat-value">{earnedAchievements.length}</div>
            <div className="quick-stat-label">Badges</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="profile-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`tab-button minecraft-btn ${activeTab === tab.id ? 'primary' : 'secondary'}`}
            onClick={() => setActiveTab(tab.id)}
          >
            <span className="tab-icon">{tab.icon}</span>
            <span className="tab-label">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="tab-content">
        {activeTab === 'overview' && (
          <div className="overview-tab">
            <div className="stats-grid">
              <div className="stat-card minecraft-card">
                <div className="stat-header">
                  <div className="stat-icon">📈</div>
                  <h3>Activity Stats</h3>
                </div>
                <div className="stat-details">
                  <div className="stat-row">
                    <span>This Week:</span>
                    <span className="stat-value">{activitiesThisWeek} activities</span>
                  </div>
                  <div className="stat-row">
                    <span>Favorite Activity:</span>
                    <span className="stat-value">{topActivity}</span>
                  </div>
                  <div className="stat-row">
                    <span>Avg Credits/Activity:</span>
                    <span className="stat-value">{averageCreditsPerActivity} credits</span>
                  </div>
                </div>
              </div>

              <div className="stat-card minecraft-card">
                <div className="stat-header">
                  <div className="stat-icon">⭐</div>
                  <h3>Recent Badges</h3>
                </div>
                <div className="recent-badges">
                  {earnedAchievements.slice(0, 3).map((achievement) => (
                    <div key={achievement.id} className="mini-badge">
                      <div className="mini-badge-icon">{achievement.icon}</div>
                      <div className="mini-badge-name">{achievement.name}</div>
                    </div>
                  ))}
                  {earnedAchievements.length === 0 && (
                    <p className="no-badges">Complete activities to earn badges!</p>
                  )}
                </div>
              </div>

              <div className="stat-card minecraft-card">
                <div className="stat-header">
                  <div className="stat-icon">🎯</div>
                  <h3>Progress</h3>
                </div>
                <div className="progress-items">
                  <div className="progress-item">
                    <div className="progress-label">
                      <span>Credits Progress</span>
                      <span>{totalCredits}/100</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${Math.min(100, (totalCredits / 100) * 100)}%` }}
                      />
                    </div>
                  </div>
                  <div className="progress-item">
                    <div className="progress-label">
                      <span>Activities Progress</span>
                      <span>{totalActivities}/25</span>
                    </div>
                    <div className="progress-bar">
                      <div 
                        className="progress-fill"
                        style={{ width: `${Math.min(100, (totalActivities / 25) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="history-tab">
            <div className="history-header">
              <h2>Activity History</h2>
              <p>Your complete practice journey</p>
            </div>
            
            {transactions.length === 0 ? (
              <div className="empty-history minecraft-card">
                <div className="empty-icon">📜</div>
                <p>No activities completed yet!</p>
                <p>Start practicing to build your history.</p>
              </div>
            ) : (
              <div className="history-list">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="history-item minecraft-card">
                    <div className="history-date">
                      {format(new Date(transaction.date), 'MMM dd, yyyy HH:mm')}
                    </div>
                    <div className="history-activity">
                      <h4>{transaction.activityName}</h4>
                      {transaction.notes && (
                        <p className="history-notes">{transaction.notes}</p>
                      )}
                    </div>
                    <div className="history-credits">
                      <span className="credits-icon">💎</span>
                      <span className="credits-value">+{transaction.credits}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="achievements-tab">
            <div className="achievements-header">
              <h2>Achievement Badges</h2>
              <p>Unlock badges by completing practice activities!</p>
            </div>

            <div className="achievements-section">
              <h3>🏆 Earned Badges ({earnedAchievements.length})</h3>
              <div className="badges-grid">
                {earnedAchievements.map((achievement) => (
                  <div key={achievement.id} className="badge-card earned minecraft-card">
                    <div className="badge-icon">{achievement.icon}</div>
                    <h4 className="badge-name">{achievement.name}</h4>
                    <p className="badge-description">{achievement.description}</p>
                    {achievement.earnedDate && (
                      <div className="badge-date">
                        Earned: {format(new Date(achievement.earnedDate), 'MMM dd, yyyy')}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {lockedAchievements.length > 0 && (
              <div className="achievements-section">
                <h3>🔒 Locked Badges ({lockedAchievements.length})</h3>
                <div className="badges-grid">
                  {lockedAchievements.map((achievement) => (
                    <div key={achievement.id} className="badge-card locked minecraft-card">
                      <div className="badge-icon locked-icon">{achievement.icon}</div>
                      <h4 className="badge-name">{achievement.name}</h4>
                      <p className="badge-description">{achievement.description}</p>
                      <div className="badge-locked">Keep practicing to unlock!</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
