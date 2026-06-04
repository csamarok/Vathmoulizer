import React, { useMemo } from 'react';
import { Plus, X, Calculator } from 'lucide-react';

export function calculateSubCalculatorAverage(data) {
  if (!data || !data.exercises) return { average: 0, warning: null };
  const { method, exercises } = data;
  
  let sum = 0;
  let warn = null;

  if (method === 'equal') {
    const valid = exercises.filter(e => e.grade !== '');
    if (valid.length === 0) return { average: 0, warning: null };
    
    valid.forEach(e => {
      sum += parseFloat(e.grade) || 0;
    });
    return { average: sum / valid.length, warning: null };
  } else {
    let totalWeight = 0;
    let completedWeight = 0;

    exercises.forEach(e => {
      const w = parseFloat(e.weight) || 0;
      const g = parseFloat(e.grade) || 0;
      totalWeight += w;
      
      if (e.grade !== '') {
        sum += (g * w) / 100;
        completedWeight += w;
      }
    });

    if (exercises.length > 0 && Math.abs(totalWeight - 100) > 0.1) {
      warn = `Weights sum to ${totalWeight}%. Must equal 100%.`;
    }

    if (completedWeight === 0) return { average: 0, warning: warn };
    const avg = sum / (completedWeight / 100);
    return { average: avg, warning: warn };
  }
}

export default function ExerciseCalculator({ data, onChange }) {
  if (!data) return null;
  const { method, exercises } = data;

  const setMethod = (newMethod) => {
    onChange({ ...data, method: newMethod });
  };

  const addExercise = () => {
    onChange({
      ...data,
      exercises: [
        ...exercises, 
        { id: Date.now(), name: `Exercise ${exercises.length + 1}`, grade: '', weight: '' }
      ]
    });
  };

  const removeExercise = (id) => {
    onChange({
      ...data,
      exercises: exercises.filter(e => e.id !== id)
    });
  };

  const updateExercise = (id, field, value) => {
    onChange({
      ...data,
      exercises: exercises.map(e => e.id === id ? { ...e, [field]: value } : e)
    });
  };

  const { average, warning } = useMemo(() => calculateSubCalculatorAverage(data), [data]);

  const gridTemplateColumns = method === 'equal' 
    ? '48px 2fr 1fr 48px' 
    : '48px 2fr 1fr 1fr 48px';

  return (
    <div style={{ padding: '24px', backgroundColor: 'rgba(0,0,0,0.2)', borderBottom: '1px solid var(--border-color)' }}>
      <div className="flex justify-between items-center mb-4">
        <h3 className="flex items-center gap-2 text-sm uppercase tracking-wide text-muted font-medium">
          <Calculator size={16} />
          Sub-Calculator
        </h3>
        <div className="flex">
          <button 
            className="text-xs" 
            style={{ 
              padding: '4px 10px',
              border: '1px solid var(--border-color)',
              background: method === 'equal' ? 'var(--primary-accent)' : 'transparent',
              color: method === 'equal' ? 'var(--bg-color)' : 'var(--text-main)',
              cursor: 'pointer',
              fontWeight: '500'
            }}
            onClick={() => setMethod('equal')}
          >
            Equal Wt
          </button>
          <button 
            className="text-xs" 
            style={{ 
              padding: '4px 10px',
              border: '1px solid var(--border-color)',
              borderLeft: 'none',
              background: method === 'custom' ? 'var(--primary-accent)' : 'transparent',
              color: method === 'custom' ? 'var(--bg-color)' : 'var(--text-main)',
              cursor: 'pointer',
              fontWeight: '500'
            }}
            onClick={() => setMethod('custom')}
          >
            Custom Wt
          </button>
        </div>
      </div>

      <div className="table-container flex-col mb-4">
        <div className="component-grid-header" style={{ gridTemplateColumns, backgroundColor: 'rgba(255,255,255,0.02)' }}>
          <div className="table-cell justify-center text-muted font-medium text-xs">#</div>
          <div className="table-cell text-xs font-medium text-muted uppercase tracking-wide p-3" style={{ padding: '8px' }}>Exercise Name</div>
          {method === 'custom' && (
            <div className="table-cell text-xs font-medium text-muted uppercase tracking-wide p-3" style={{ padding: '8px' }}>Wt (%)</div>
          )}
          <div className="table-cell text-xs font-medium text-muted uppercase tracking-wide p-3" style={{ padding: '8px' }}>Grade (0-10)</div>
          <div className="table-cell"></div>
        </div>

        {exercises.map((ex, i) => (
          <div key={ex.id} className="component-row" style={{ gridTemplateColumns, borderBottom: i === exercises.length - 1 ? 'none' : '1px solid var(--border-color)' }}>
            <div className="table-cell justify-center text-muted font-medium text-xs">
              {i + 1}
            </div>
            <div className="table-cell">
              <input 
                className="table-input"
                style={{ padding: '8px' }}
                value={ex.name}
                onChange={(e) => updateExercise(ex.id, 'name', e.target.value)}
                placeholder={`Item ${i + 1}`}
              />
            </div>
            {method === 'custom' && (
              <div className="table-cell">
                <input 
                  type="number"
                  className="table-input text-center"
                  style={{ padding: '8px' }}
                  value={ex.weight}
                  onChange={(e) => updateExercise(ex.id, 'weight', e.target.value)}
                  placeholder="0"
                  min="0"
                  max="100"
                />
              </div>
            )}
            <div className="table-cell">
              <input 
                type="number"
                className="table-input text-center"
                style={{ padding: '8px' }}
                value={ex.grade}
                onChange={(e) => updateExercise(ex.id, 'grade', e.target.value)}
                placeholder="..."
                min="0"
                max="10"
                step="0.1"
              />
            </div>
            <div className="table-cell justify-center items-center">
              <button className="btn-danger flex items-center justify-center p-0" onClick={() => removeExercise(ex.id)}>
                <X size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex justify-between items-center">
        <button className="btn btn-secondary text-xs" style={{ padding: '6px 12px' }} onClick={addExercise}>
          <Plus size={14} /> Add Item
        </button>
        
        <div className="flex items-center gap-4">
          {warning && <div className="text-xs text-error">{warning}</div>}
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-muted uppercase tracking-wide">Sub-Average:</span>
            <span className="text-lg font-bold" style={{ color: 'var(--primary-accent)' }}>{average.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
