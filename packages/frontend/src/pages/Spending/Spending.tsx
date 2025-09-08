import React, { useEffect, useMemo, useState } from 'react';
import './Spending.css';
import api from '../../services/apiService';

interface Category {
  id: string;
  name: string;
  description: string;
  icon: string;
}

const quickSpends = [
  { key: 'books', label: 'Books', credits: 15, icon: '📚', description: 'Buy a book' },
  {
    key: 'goodgames',
    label: 'Good Games',
    credits: 4,
    icon: '🎮',
    description: 'Good Games spend',
  },
  {
    key: 'computer',
    label: 'Computer',
    credits: 1500,
    icon: '💻',
    description: 'Save towards a computer',
  },
  {
    key: 'ebay',
    label: 'Selling on eBay',
    credits: undefined as number | undefined,
    icon: '💰',
    description: 'Admin decides amount',
  },
];

const Spending: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [customNotes, setCustomNotes] = useState<string>('');
  const [adminAmount, setAdminAmount] = useState<number | ''>('');

  useEffect(() => {
    const load = async () => {
      try {
        const res: any = await api.getSpendingCategories();
        const list = Array.isArray(res) ? res : (res?.data ?? []);
        setCategories(list);
      } catch (e: any) {
        setError(e.message || 'Failed to load categories');
      }
    };
    load();
  }, []);

  const categoryByName = useMemo(() => {
    const map = new Map<string, Category>();
    categories.forEach((c) => map.set(c.name.toLowerCase(), c));
    return map;
  }, [categories]);

  const handleQuickSpend = async (key: string) => {
    try {
      setLoading(true);
      setError(null);

      let categoryName = '';
      let credits: number | undefined = undefined;
      let description = '';

      const qs = quickSpends.find((q) => q.key === key)!;
      categoryName = qs.label;
      credits = qs.credits;
      description = qs.description;

      const category = categoryByName.get(categoryName.toLowerCase());
      if (!category) {
        throw new Error(`Category not found: ${categoryName}`);
      }

      // For ebay, let admin choose amount -> omit credits so backend can allow admin override later
      const payload: any = {
        categoryId: category.id,
        description: description + (customNotes ? ` — ${customNotes}` : ''),
      };
      if (credits !== undefined) {
        payload.credits = credits;
      } else if (key === 'ebay' && adminAmount !== '' && !Number.isNaN(adminAmount)) {
        payload.credits = Number(adminAmount);
      }

      await api.createSpendingRequest(payload.categoryId, payload.credits, payload.description);
      alert('Spending request submitted!');
      setCustomNotes('');
      setAdminAmount('');
    } catch (e: any) {
      setError(e.message || 'Failed to create spending request');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="spending-container">
      <h1 className="spending-title">Spending</h1>
      <p className="spending-subtitle">Choose a quick spend or request something else.</p>

      {error && <div className="error-banner">{error}</div>}

      <div className="notes-row">
        <label>Notes:</label>
        <input
          className="notes-input"
          type="text"
          value={customNotes}
          onChange={(e) => setCustomNotes(e.target.value)}
          placeholder="Optional notes to include with the request"
        />
      </div>

      <div className="quick-grid">
        {quickSpends.map((q) => (
          <button
            key={q.key}
            className="quick-card"
            disabled={loading}
            onClick={() => handleQuickSpend(q.key)}
          >
            <div className="quick-icon">{q.icon}</div>
            <div className="quick-info">
              <div className="quick-label">{q.label}</div>
              <div className="quick-credits">
                {q.credits !== undefined ? `${q.credits} pc` : 'Admin decides'}
              </div>
            </div>
          </button>
        ))}
      </div>

      <div className="admin-amount" hidden={false}>
        <label>Admin amount (for eBay):</label>
        <input
          type="number"
          min={0}
          value={adminAmount}
          onChange={(e) => setAdminAmount(e.target.value === '' ? '' : Number(e.target.value))}
          placeholder="Enter amount for eBay (optional)"
        />
      </div>

      <h2 className="spending-subheading">Or choose a category</h2>
      <div className="categories-grid">
        {categories.map((c) => (
          <button
            key={c.id}
            className="category-card"
            disabled={loading}
            onClick={() => {
              // default 1 pc, user can adjust on backend/admin side
              api
                .createSpendingRequest(c.id, 1, c.name + (customNotes ? ` — ${customNotes}` : ''))
                .then(() => alert('Request submitted!'))
                .catch((e) => setError(e.message || 'Failed'));
            }}
          >
            <div className="category-icon">{c.icon}</div>
            <div className="category-info">
              <div className="category-name">{c.name}</div>
              <div className="category-desc">{c.description}</div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default Spending;
