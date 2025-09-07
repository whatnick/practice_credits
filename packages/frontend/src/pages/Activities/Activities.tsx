import React, { useState } from 'react';
import { useCredits } from '../../contexts/CreditsContext';
import { useAuth } from '../../contexts/AuthContext';
import toast from 'react-hot-toast';
import './Activities.css';

const Activities: React.FC = () => {
  const { activities, addTransaction, loading } = useCredits();
  const { user } = useAuth();
  const [selectedActivity, setSelectedActivity] = useState<string | null>(null);
  const [notes, setNotes] = useState('');

  const handleActivityClick = async (activityId: string) => {
    if (user?.role !== 'admin') {
      toast.error('Only admins can add activities!');
      return;
    }

    const activity = activities.find(a => a.id === activityId);
    if (!activity) return;

    try {
      await addTransaction(activityId, activity.baseCredits, notes || undefined);
      toast.success(`+${activity.baseCredits} credits for ${activity.name}!`);
      setNotes('');
      setSelectedActivity(null);
    } catch (error) {
      toast.error('Failed to add activity');
    }
  };

  const categoryColors = {
    household: '#8B4513',
    education: '#4CAF50',
    extracurricular: '#FF9800',
    entrepreneurial: '#FFD700'
  };

  const categoryIcons = {
    household: '🏠',
    education: '📚',
    extracurricular: '⚡',
    entrepreneurial: '💰'
  };

  const groupedActivities = activities.reduce((acc, activity) => {
    if (!acc[activity.category]) {
      acc[activity.category] = [];
    }
    acc[activity.category].push(activity);
    return acc;
  }, {} as Record<string, typeof activities>);

  return (
    <div className="activities-container">
      <div className="activities-header">
        <h1 className="page-title">⚡ Practice Activities</h1>
        <p className="page-subtitle">
          {user?.role === 'admin' 
            ? 'Click on activities to award credits!' 
            : 'Here are all the ways you can earn Practice Credits!'}
        </p>
      </div>

      {user?.role === 'admin' && (
        <div className="admin-panel minecraft-card">
          <h3>Admin Panel</h3>
          <p>As an admin, you can click any activity to award credits.</p>
          {selectedActivity && (
            <div className="notes-input">
              <label>Add notes (optional):</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="minecraft-input"
                placeholder="Optional notes about this activity..."
              />
            </div>
          )}
        </div>
      )}

      <div className="categories-grid">
        {Object.entries(groupedActivities).map(([category, categoryActivities]) => (
          <div key={category} className="category-section">
            <h2 className="category-title">
              <span className="category-icon">
                {categoryIcons[category as keyof typeof categoryIcons]}
              </span>
              {category.charAt(0).toUpperCase() + category.slice(1)} Activities
            </h2>
            
            <div className="activities-grid">
              {categoryActivities.map((activity) => (
                <div
                  key={activity.id}
                  className={`activity-card minecraft-card ${
                    user?.role === 'admin' ? 'clickable' : ''
                  } ${selectedActivity === activity.id ? 'selected' : ''}`}
                  onClick={() => {
                    if (user?.role === 'admin') {
                      setSelectedActivity(activity.id);
                    }
                  }}
                  style={{
                    borderLeftColor: categoryColors[category as keyof typeof categoryColors],
                    borderLeftWidth: '6px'
                  }}
                >
                  <div className="activity-header">
                    <div className="activity-icon">
                      {activity.icon}
                    </div>
                    <div className="activity-info">
                      <h3 className="activity-name">{activity.name}</h3>
                      <p className="activity-description">{activity.description}</p>
                    </div>
                  </div>
                  
                  <div className="activity-footer">
                    <div className="activity-credits">
                      <span className="credits-icon">💎</span>
                      <span className="credits-value">{activity.baseCredits}</span>
                    </div>
                    
                    {user?.role === 'admin' && (
                      <button
                        className="minecraft-btn primary add-credit-btn"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleActivityClick(activity.id);
                        }}
                        disabled={loading}
                      >
                        {loading ? '...' : 'Award'}
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="activity-tips minecraft-card dark">
        <h3>🎯 Activity Tips</h3>
        <div className="tips-grid">
          <div className="tip-item">
            <div className="tip-icon">🌟</div>
            <p>Complete activities regularly for bonus achievements!</p>
          </div>
          <div className="tip-item">
            <div className="tip-icon">🔥</div>
            <p>Different activities have different credit values based on difficulty!</p>
          </div>
          <div className="tip-item">
            <div className="tip-icon">💪</div>
            <p>Mix different types of activities for well-rounded practice!</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Activities;
