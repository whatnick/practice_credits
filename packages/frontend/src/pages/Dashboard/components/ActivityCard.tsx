import React from 'react';
import { Activity } from '../../../contexts/CreditsContext';
import { useCredits } from '../../../contexts/CreditsContext';
import { useAuth } from '../../../contexts/AuthContext';
import toast from 'react-hot-toast';

interface ActivityCardProps {
  activity: Activity;
  isQuickAction?: boolean;
}

const ActivityCard: React.FC<ActivityCardProps> = ({ activity, isQuickAction = false }) => {
  const { addTransaction, loading } = useCredits();
  const { user } = useAuth();

  const handleQuickAdd = async () => {
    if (user?.role !== 'admin') {
      toast.error('Only admins can add activities!');
      return;
    }

    try {
      await addTransaction(activity.id, activity.baseCredits);
      toast.success(`+${activity.baseCredits} credits for ${activity.name}!`);
    } catch (error) {
      toast.error('Failed to add activity');
    }
  };

  return (
    <div className="activity-card minecraft-card">
      <div className="activity-header">
        <div className="activity-icon">
          {activity.icon}
        </div>
        <div className="activity-info">
          <h4 className="activity-name">{activity.name}</h4>
          <p className="activity-description">{activity.description}</p>
        </div>
      </div>
      
      <div className="activity-footer">
        <div className="activity-credits">
          <span className="credits-icon">💎</span>
          <span className="credits-value">{activity.baseCredits}</span>
        </div>
        
        {isQuickAction && user?.role === 'admin' && (
          <button
            className="minecraft-btn primary quick-add-btn"
            onClick={handleQuickAdd}
            disabled={loading}
          >
            {loading ? '...' : '+'}
          </button>
        )}
      </div>
    </div>
  );
};

export default ActivityCard;
