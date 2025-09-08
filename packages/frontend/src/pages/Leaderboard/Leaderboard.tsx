import React from 'react';
import { useCredits } from '../../contexts/CreditsContext';
import { useAuth } from '../../contexts/AuthContext';
import './Leaderboard.css';

const Leaderboard: React.FC = () => {
  const { transactions } = useCredits();
  const { user } = useAuth();

  // Mock leaderboard data (in a real app, this would come from the backend)
  const leaderboardData = [
    {
      id: '1',
      name: 'Practice Kid',
      totalCredits: transactions.reduce((sum, t) => sum + t.credits, 0),
      activitiesCompleted: transactions.length,
      streak: 5,
      rank: 1,
      avatar: '👶',
    },
    {
      id: '2',
      name: 'Super Student',
      totalCredits: 145,
      activitiesCompleted: 23,
      streak: 3,
      rank: 2,
      avatar: '🎓',
    },
    {
      id: '3',
      name: 'Practice Pro',
      totalCredits: 128,
      activitiesCompleted: 19,
      streak: 7,
      rank: 3,
      avatar: '⭐',
    },
    {
      id: '4',
      name: 'Activity Ace',
      totalCredits: 95,
      activitiesCompleted: 15,
      streak: 2,
      rank: 4,
      avatar: '🏆',
    },
  ];

  const currentUserData = leaderboardData.find((p) => p.name === user?.name) || leaderboardData[0];

  const getRankColor = (rank: number) => {
    switch (rank) {
      case 1:
        return '#FFD700'; // Gold
      case 2:
        return '#C0C0C0'; // Silver
      case 3:
        return '#CD7F32'; // Bronze
      default:
        return '#8B4513'; // Default brown
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return '👑';
      case 2:
        return '🥈';
      case 3:
        return '🥉';
      default:
        return '🏅';
    }
  };

  return (
    <div className="leaderboard-container">
      <div className="leaderboard-header">
        <h1 className="page-title">🏆 Practice Leaderboard</h1>
        <p className="page-subtitle">See how you stack up against other practice champions!</p>
      </div>

      {/* Current User Highlight */}
      <div className="current-user-card minecraft-card">
        <div
          className="user-rank-badge"
          style={{ backgroundColor: getRankColor(currentUserData.rank) }}
        >
          <span className="rank-icon">{getRankIcon(currentUserData.rank)}</span>
          <span className="rank-number">#{currentUserData.rank}</span>
        </div>
        <div className="user-info">
          <div className="user-avatar">{currentUserData.avatar}</div>
          <div className="user-details">
            <h3 className="user-name">{currentUserData.name} (You)</h3>
            <div className="user-stats">
              <div className="stat-item">
                <span className="stat-icon">💎</span>
                <span className="stat-value">{currentUserData.totalCredits}</span>
                <span className="stat-label">Credits</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">⚡</span>
                <span className="stat-value">{currentUserData.activitiesCompleted}</span>
                <span className="stat-label">Activities</span>
              </div>
              <div className="stat-item">
                <span className="stat-icon">🔥</span>
                <span className="stat-value">{currentUserData.streak}</span>
                <span className="stat-label">Streak</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full Leaderboard */}
      <div className="leaderboard-list">
        <h2 className="section-title">🌟 Top Performers</h2>

        <div className="leaderboard-items">
          {leaderboardData.map((player, index) => (
            <div
              key={player.id}
              className={`leaderboard-item minecraft-card ${
                player.name === user?.name ? 'current-user' : ''
              }`}
            >
              <div className="player-rank">
                <div className="rank-badge" style={{ backgroundColor: getRankColor(player.rank) }}>
                  <span className="rank-icon-small">{getRankIcon(player.rank)}</span>
                  <span className="rank-text">#{player.rank}</span>
                </div>
              </div>

              <div className="player-info">
                <div className="player-avatar">{player.avatar}</div>
                <div className="player-details">
                  <h4 className="player-name">
                    {player.name}
                    {player.name === user?.name && <span className="you-indicator"> (You)</span>}
                  </h4>
                  <div className="player-stats-row">
                    <div className="mini-stat">
                      <span className="mini-stat-icon">💎</span>
                      <span className="mini-stat-value">{player.totalCredits}</span>
                    </div>
                    <div className="mini-stat">
                      <span className="mini-stat-icon">⚡</span>
                      <span className="mini-stat-value">{player.activitiesCompleted}</span>
                    </div>
                    <div className="mini-stat">
                      <span className="mini-stat-icon">🔥</span>
                      <span className="mini-stat-value">{player.streak}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="player-progress">
                <div className="progress-bar">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${(player.totalCredits / Math.max(...leaderboardData.map((p) => p.totalCredits))) * 100}%`,
                      backgroundColor: getRankColor(player.rank),
                    }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Achievement Showcase */}
      <div className="achievements-showcase minecraft-card dark">
        <h2 className="section-title">🎯 Recent Achievements</h2>
        <div className="achievements-list">
          <div className="achievement-item">
            <div className="achievement-icon">🌟</div>
            <div className="achievement-info">
              <div className="achievement-title">First Steps</div>
              <div className="achievement-desc">Completed your first activity!</div>
            </div>
            <div className="achievement-date">Today</div>
          </div>
          <div className="achievement-item">
            <div className="achievement-icon">💪</div>
            <div className="achievement-info">
              <div className="achievement-title">Hard Worker</div>
              <div className="achievement-desc">Completed 5 activities in a row!</div>
            </div>
            <div className="achievement-date">Yesterday</div>
          </div>
          <div className="achievement-item">
            <div className="achievement-icon">🔥</div>
            <div className="achievement-info">
              <div className="achievement-title">On Fire</div>
              <div className="achievement-desc">Maintained a 5-day streak!</div>
            </div>
            <div className="achievement-date">2 days ago</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Leaderboard;
