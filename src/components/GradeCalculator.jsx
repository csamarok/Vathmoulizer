import React, { useState, useMemo, useEffect } from 'react';
import { Plus, Trash2, X, AlertCircle, Eye, EyeOff, LayoutGrid, HelpCircle, ChevronDown, ChevronUp, BookOpen, Calculator, RotateCcw } from 'lucide-react';
import InsightsCharts from './InsightsCharts';
import ExerciseCalculator, { calculateSubCalculatorAverage } from './ExerciseCalculator';

function Tooltip({ content, position = '' }) {
  return (
    <span className={`tooltip-container ${position}`}>
      <HelpCircle size={14} style={{ marginLeft: '6px', cursor: 'help' }} />
      <span className="tooltip-content">{content}</span>
    </span>
  );
}

export default function GradeCalculator() {
  const defaultTargetGrade = 5.0;

  const defaultSchemes = [
    { id: 'scheme1', name: 'Method 1' },
    { id: 'scheme2', name: 'Method 2' }
  ];

  const defaultComponents = [
    { id: 1, name: 'Midterm', weights: { scheme1: 30, scheme2: 0 }, grade: '', isIncluded: true },
    {
      id: 2,
      name: 'Exercises',
      weights: { scheme1: 20, scheme2: 20 },
      grade: '',
      isIncluded: true,
      subCalculator: {
        isOpen: false,
        method: 'equal',
        exercises: [
          { id: 1, name: 'Exercise 1', grade: '', weight: '' },
          { id: 2, name: 'Exercise 2', grade: '', weight: '' },
          { id: 3, name: 'Exercise 3', grade: '', weight: '' },
        ]
      }
    },
    { id: 3, name: 'Final', weights: { scheme1: 50, scheme2: 80 }, grade: '', isIncluded: true },
  ];

  const [targetGrade, setTargetGrade] = useState(() => {
    const saved = localStorage.getItem('vathmoulizer_target');
    return saved !== null ? JSON.parse(saved) : defaultTargetGrade;
  });

  const [schemes, setSchemes] = useState(() => {
    const saved = localStorage.getItem('vathmoulizer_schemes');
    return saved !== null ? JSON.parse(saved) : defaultSchemes;
  });

  const [components, setComponents] = useState(() => {
    const saved = localStorage.getItem('vathmoulizer_components');
    return saved !== null ? JSON.parse(saved) : defaultComponents;
  });

  useEffect(() => {
    localStorage.setItem('vathmoulizer_target', JSON.stringify(targetGrade));
  }, [targetGrade]);

  useEffect(() => {
    localStorage.setItem('vathmoulizer_schemes', JSON.stringify(schemes));
  }, [schemes]);

  useEffect(() => {
    localStorage.setItem('vathmoulizer_components', JSON.stringify(components));
  }, [components]);

  const resetToDefault = () => {
    if (window.confirm("Are you sure you want to reset all data back to the default example? This cannot be undone.")) {
      setTargetGrade(defaultTargetGrade);
      setSchemes(defaultSchemes);
      setComponents(defaultComponents);
      localStorage.removeItem('vathmoulizer_target');
      localStorage.removeItem('vathmoulizer_schemes');
      localStorage.removeItem('vathmoulizer_components');
    }
  };

  const [showGuide, setShowGuide] = useState(() => {
    const saved = localStorage.getItem('vathmoulizer_show_guide');
    return saved !== null ? JSON.parse(saved) : true;
  });

  const toggleGuide = () => {
    setShowGuide(prev => {
      const next = !prev;
      localStorage.setItem('vathmoulizer_show_guide', JSON.stringify(next));
      return next;
    });
  };

  const addComponent = () => {
    const emptyWeights = {};
    schemes.forEach(s => { emptyWeights[s.id] = 0; });
    setComponents([
      ...components,
      { id: Date.now(), name: '', weights: emptyWeights, grade: '', isIncluded: true }
    ]);
  };

  const addScheme = () => {
    const newId = `scheme${Date.now()}`;
    const newName = `Method ${schemes.length + 1}`;
    setSchemes([...schemes, { id: newId, name: newName }]);
    setComponents(components.map(c => ({
      ...c,
      weights: { ...c.weights, [newId]: 0 }
    })));
  };

  const updateComponent = (id, field, value) => {
    setComponents(components.map(c =>
      c.id === id ? { ...c, [field]: value } : c
    ));
  };

  const updateComponentWeight = (compId, schemeId, val) => {
    setComponents(components.map(c => {
      if (c.id === compId) {
        return { ...c, weights: { ...c.weights, [schemeId]: val } };
      }
      return c;
    }));
  };

  const updateSchemeName = (schemeId, newName) => {
    setSchemes(schemes.map(s => s.id === schemeId ? { ...s, name: newName } : s));
  };

  const removeScheme = (schemeId) => {
    if (schemes.length <= 1) return; // Must have at least 1
    setSchemes(schemes.filter(s => s.id !== schemeId));
  };

  const removeComponent = (id) => {
    setComponents(components.filter(c => c.id !== id));
  };

  const toggleSubCalculator = (id) => {
    setComponents(components.map(c => {
      if (c.id === id) {
        if (!c.subCalculator) {
          return {
            ...c,
            subCalculator: {
              isOpen: true,
              method: 'equal',
              exercises: [
                { id: 1, name: 'Item 1', grade: '', weight: '' },
                { id: 2, name: 'Item 2', grade: '', weight: '' }
              ]
            }
          };
        }
        return { ...c, subCalculator: { ...c.subCalculator, isOpen: !c.subCalculator.isOpen } };
      }
      return c;
    }));
  };

  const updateSubCalculator = (id, newData) => {
    setComponents(components.map(c => {
      if (c.id === id) {
        const { average } = calculateSubCalculatorAverage(newData);
        return {
          ...c,
          subCalculator: newData,
          grade: average > 0 ? average.toFixed(2) : ''
        };
      }
      return c;
    }));
  };

  // Math Engine
  const { results, bestCurrentScheme, easiestPathScheme, warnings } = useMemo(() => {
    const res = schemes.map(scheme => {
      let tWeight = 0;
      let earned = 0;
      let lost = 0;
      let rWeight = 0;

      components.forEach(c => {
        if (c.isIncluded === false) return;
        const w = parseFloat(c.weights[scheme.id]) || 0;
        tWeight += w;

        if (c.grade !== '' && c.grade !== null) {
          const g = parseFloat(c.grade) || 0;
          earned += (w / 100) * g;
          lost += (w / 100) * (10 - g);
        } else {
          rWeight += w;
        }
      });

      const remaining = (rWeight / 100) * 10;

      let warning = null;
      if (Math.abs(tWeight - 100) > 0.01) {
        warning = `${scheme.name}: Total weight is ${tWeight.toFixed(1)}% (should be 100%)`;
      }

      let needed = 0;
      let st = 'calculating';

      if (rWeight === 0) {
        if (earned >= targetGrade) st = 'secured';
        else st = 'impossible';
      } else {
        needed = (targetGrade - earned) / (rWeight / 100);
        if (needed <= 0) { st = 'secured'; needed = 0; }
        else if (needed > 10) st = 'impossible';
        else st = 'possible';
      }

      return {
        schemeId: scheme.id,
        schemeName: scheme.name,
        totalWeight: tWeight,
        weightWarning: warning,
        pointsEarned: earned,
        pointsLost: lost,
        pointsRemaining: remaining,
        remainingWeight: rWeight,
        neededOnRemaining: needed,
        status: st
      };
    });

    const warns = res.map(r => r.weightWarning).filter(Boolean);

    // Best scheme right now (max points earned)
    let bestCurrent = res[0];
    for (let i = 1; i < res.length; i++) {
      if (res[i].pointsEarned > bestCurrent.pointsEarned) {
        bestCurrent = res[i];
      }
    }

    // Easiest path scheme to reach target grade
    let easiest = res.find(r => r.status === 'secured');
    if (!easiest) {
      const possibleSchemes = res.filter(r => r.status === 'possible');
      if (possibleSchemes.length > 0) {
        easiest = possibleSchemes.reduce((prev, curr) => curr.neededOnRemaining < prev.neededOnRemaining ? curr : prev);
      } else {
        // if all impossible or calculating, just pick the first or one with highest earned
        easiest = bestCurrent;
      }
    }

    return { results: res, bestCurrentScheme: bestCurrent, easiestPathScheme: easiest, warnings: warns };

  }, [components, targetGrade, schemes]);

  // Layout logic
  // Columns: Eye(48px) | Name(2fr) | Weights(1fr each) | Grade(1fr) | Trash(48px)
  const gridTemplateColumns = `48px 2fr ${schemes.map(() => '1fr').join(' ')} 1fr 48px`;

  // For chart data, we use the easiest path scheme or best current scheme
  // Let's visualize the easiest path scheme by default as it is what matters for the target.
  const chartScheme = easiestPathScheme || bestCurrentScheme;
  const chartComponents = components.filter(c => c.isIncluded !== false).map(c => ({
    name: c.name,
    weight: parseFloat(c.weights[chartScheme?.schemeId]) || 0
  }));

  return (
    <div className="flex-col gap-6">
      {/* Quick Start Guide Accordion */}
      <div className="guide-card">
        <div className="guide-header" onClick={toggleGuide}>
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-primary-accent" />
            <span className="font-medium text-sm text-main">Quick Start Guide</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {showGuide ? <ChevronUp size={18} className="text-muted" /> : <ChevronDown size={18} className="text-muted" />}
          </div>
        </div>
        {showGuide && (
          <div className="guide-content animate-fade-in">
            <div className="guide-grid">
              <div className="guide-step">
                <span className="guide-step-icon">🎯</span>
                <div>
                  <h4 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-main)' }}>1. Set Target Grade</h4>
                  <p className="text-xs text-muted" style={{ lineHeight: '1.4' }}>Enter your target final mark (e.g. 5.0 to pass, or higher for specific goals).</p>
                </div>
              </div>

              <div className="guide-step">
                <span className="guide-step-icon">⚖️</span>
                <div>
                  <h4 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-main)' }}>2. Weights & Grades</h4>
                  <p className="text-xs text-muted" style={{ lineHeight: '1.4' }}>Add course components. Enter their weights (%) and grades (0-10) received. <strong>Leave future grades blank!</strong></p>
                </div>
              </div>

              <div className="guide-step">
                <span className="guide-step-icon">🔀</span>
                <div>
                  <h4 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-main)' }}>3. Multiple Methods</h4>
                  <p className="text-xs text-muted" style={{ lineHeight: '1.4' }}>Use <strong>Add Method</strong> to test alternative grading setups side-by-side (e.g. with vs. without midterm exam).</p>
                </div>
              </div>

              <div className="guide-step">
                <span className="guide-step-icon">🔮</span>
                <div>
                  <h4 className="text-sm font-semibold mb-1" style={{ color: 'var(--text-main)' }}>4. "What If" Engine</h4>
                  <p className="text-xs text-muted" style={{ lineHeight: '1.4' }}>We'll automatically calculate what average grade you need on remaining components to achieve your target, using the easiest method.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="grid-2">
        {/* Left Column - Inputs */}
        <div className="flex-col gap-6">

          {/* Course Info */}
          <div className="card">
            <h2 className="mb-4">Course Info</h2>
            <div className="flex-col gap-4">
              <div>
                <label className="text-sm font-medium text-muted mb-2 flex items-center">
                  Target Grade (Out of 10.0)
                  <Tooltip content="The final passing grade or specific goal you want to achieve for the entire course. For example, 5.0 is the standard passing grade. The What-If Engine uses this to calculate exactly how well you need to do on your remaining assignments." position="tooltip-right" />
                </label>
                <input
                  type="number"
                  className="input-field text-lg"
                  step="0.1"
                  min="0"
                  max="10"
                  value={targetGrade}
                  onChange={(e) => setTargetGrade(parseFloat(e.target.value) || 0)}
                />
              </div>
            </div>
          </div>

          {/* Grade Breakdown */}
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h2 className="flex items-center">
                Grade Breakdown
                <Tooltip content="List all components of your course here (e.g., Midterm, Final, Exercises). If your professor offers different ways to calculate your final grade (e.g., dropping a bad midterm), use 'Add Method' to create multiple columns and compare them to see which gives you the highest score." position="tooltip-right" />
              </h2>
              <div className="flex gap-2">
                <button className="btn btn-secondary text-sm" onClick={resetToDefault} title="Reset to Default" style={{ color: 'var(--error-color)', borderColor: 'var(--border-color)' }}>
                  <RotateCcw size={16} /> Reset
                </button>
                <button className="btn btn-secondary text-sm" onClick={addScheme} style={{ position: 'relative' }}>
                  <LayoutGrid size={16} /> Add Method
                  <Tooltip content="Does your course have alternative grading rules? Click here to add another column. You can enter different weights for the same assignments, and Vathmoulizer will automatically figure out which method gives you the highest final grade." position="tooltip-left" />
                </button>
                <button className="btn btn-secondary text-sm" onClick={addComponent}>
                  <Plus size={16} /> Add Component
                </button>
              </div>
            </div>

            <div className="table-container flex-col">
              {/* Headers */}
              <div className="component-grid-header" style={{ gridTemplateColumns }}>
                <div className="flex items-center justify-center table-cell" style={{ padding: '12px' }}>
                  <Tooltip content="Visibility Toggle: Click the eye icon next to any component to completely exclude it from all math calculations. This is useful for testing 'What If' scenarios where an assignment is cancelled or dropped." position="tooltip-right" />
                </div>
                <div className="text-xs font-medium text-muted uppercase tracking-wide table-cell flex items-center" style={{ padding: '12px' }}>Component Name</div>

                {schemes.map((scheme, idx) => (
                  <div key={scheme.id} className="flex-col table-cell" style={{ padding: '12px', alignItems: 'stretch' }}>
                    <div
                      className="text-sm font-bold text-center"
                      style={{ padding: '6px', color: 'var(--text-main)', wordBreak: 'break-word', lineHeight: '1.2' }}
                    >
                      {scheme.name}
                    </div>
                    <div className="flex justify-between items-center mt-2" style={{ width: '100%' }}>
                      <span className="text-xs font-medium text-muted uppercase tracking-wide flex items-center">
                        Wt (%)
                        {idx === 0 && <Tooltip content="Enter the percentage weight for each component. The sum of all weights in a single column MUST equal exactly 100%. If they don't, a warning will appear below." position="tooltip-right" />}
                      </span>
                      {schemes.length > 1 && (
                        <button className="btn-danger p-0 flex items-center justify-center" onClick={() => removeScheme(scheme.id)} title="Remove Method">
                          <X size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                <div className="text-xs font-medium text-muted uppercase tracking-wide flex items-center table-cell" style={{ padding: '12px' }}>
                  Grade (0-10)
                  <Tooltip content="Enter the grade you received for this component on a scale of 0 to 10. IMPORTANT: If you haven't taken the exam or submitted the assignment yet, leave this field completely blank! The 'What If' engine needs it to be blank to calculate your required future score." position="tooltip-left" />
                </div>
                <div className="table-cell"></div>
              </div>

              {/* Rows */}
              {components.map(comp => (
                <React.Fragment key={comp.id}>
                  <div className="component-row" style={{
                    gridTemplateColumns,
                    opacity: comp.isIncluded === false ? 0.4 : 1
                  }}>
                    <div className="table-cell flex justify-center items-center">
                      <button
                        className="btn-secondary"
                        style={{ border: 'none', background: 'transparent', color: comp.isIncluded === false ? 'var(--text-muted)' : 'var(--primary-accent)', cursor: 'pointer', padding: '0', display: 'flex', justifyContent: 'center' }}
                        onClick={() => updateComponent(comp.id, 'isIncluded', comp.isIncluded !== false ? false : true)}
                        title={comp.isIncluded === false ? "Include component" : "Exclude component"}
                      >
                        {comp.isIncluded === false ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <div className="table-cell">
                      <input
                        type="text"
                        className="table-input"
                        placeholder="e.g., Final"
                        value={comp.name}
                        onChange={(e) => updateComponent(comp.id, 'name', e.target.value)}
                        disabled={comp.isIncluded === false}
                      />
                    </div>

                    {schemes.map(scheme => (
                      <div key={scheme.id} className="table-cell">
                        <input
                          type="number"
                          className="table-input text-center"
                          placeholder="0"
                          min="0"
                          max="100"
                          value={comp.weights[scheme.id] !== undefined ? comp.weights[scheme.id] : ''}
                          onChange={(e) => updateComponentWeight(comp.id, scheme.id, e.target.value)}
                          disabled={comp.isIncluded === false}
                        />
                      </div>
                    ))}

                    <div className="table-cell flex items-center justify-between" style={{ padding: '0 8px' }}>
                      <input
                        type="number"
                        className="table-input text-center"
                        style={{ padding: '12px 0' }}
                        placeholder="..."
                        min="0"
                        max="10"
                        step="0.1"
                        value={comp.grade}
                        onChange={(e) => updateComponent(comp.id, 'grade', e.target.value)}
                        disabled={comp.isIncluded === false || comp.subCalculator?.isOpen}
                      />
                      <button
                        className="btn-secondary flex items-center justify-center"
                        style={{ border: 'none', background: 'transparent', padding: '4px', cursor: 'pointer', color: comp.subCalculator?.isOpen ? 'var(--primary-accent)' : 'var(--text-muted)' }}
                        onClick={() => toggleSubCalculator(comp.id)}
                        title="Toggle Sub-Calculator"
                      >
                        <Calculator size={16} />
                      </button>
                    </div>
                    <div className="table-cell flex justify-center items-center">
                      <button
                        className="btn-danger flex items-center justify-center p-0"
                        onClick={() => removeComponent(comp.id)}
                        title="Remove"
                      >
                        <X size={18} />
                      </button>
                    </div>
                  </div>

                  {comp.subCalculator?.isOpen && (
                    <div style={{ backgroundColor: 'var(--surface-color)', borderBottom: '1px solid var(--border-color)' }}>
                      <ExerciseCalculator
                        data={comp.subCalculator}
                        onChange={(newData) => updateSubCalculator(comp.id, newData)}
                      />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>

            {warnings.length > 0 && (
              <div className="flex-col gap-2 mt-4">
                {warnings.map((w, i) => (
                  <div key={i} className="warning-text animate-fade-in">
                    <AlertCircle size={16} />
                    {w}
                  </div>
                ))}
              </div>
            )}
          </div>

          <ExerciseCalculator />

        </div>

        {/* Right Column - Insights & What If */}
        <div className="flex-col gap-6">

          {/* Current Status Box */}
          <div className="card text-center">
            <h2 className="text-muted text-sm font-medium uppercase tracking-wide mb-2 flex items-center justify-center">
              Current Best Score
              <Tooltip content="The raw total points (out of 10) you have mathematically secured so far based only on entered grades. Blank grades are treated as a 0 here. If you have multiple methods, this shows the highest score you're currently achieving." position="tooltip-left" />
            </h2>
            <div className="stat-value">{bestCurrentScheme?.pointsEarned.toFixed(2)} / 10.0</div>
            {schemes.length > 1 && (
              <p className="text-xs text-muted mt-2">via {bestCurrentScheme?.schemeName}</p>
            )}
          </div>

          {/* What If Engine Result */}
          <div className="card target-needed-block">
            <h2 className="mb-2 flex items-center">
              "What If" Engine
              <Tooltip content="Calculates the exact average score you need on all remaining blank components to hit your Target Grade. It automatically compares all your grading methods and highlights the easiest possible path to passing." position="tooltip-left" />
            </h2>
            <p className="text-sm text-muted mb-4">
              To reach your target of <strong className="text-main">{targetGrade.toFixed(1)}</strong>, the easiest path requires ({easiestPathScheme?.remainingWeight.toFixed(1)}% remaining weight):
            </p>

            <div className="stat-box">
              {easiestPathScheme?.status === 'secured' && (
                <div className="stat-value secured animate-fade-in">Target Already Secured! 🎉</div>
              )}

              {easiestPathScheme?.status === 'impossible' && (
                <div className="stat-value impossible animate-fade-in">Mathematically Impossible 😔</div>
              )}

              {easiestPathScheme?.status === 'possible' && (
                <div className="stat-value animate-fade-in">
                  {easiestPathScheme.neededOnRemaining.toFixed(2)} <span className="text-lg text-muted font-medium">/ 10</span>
                </div>
              )}

              {easiestPathScheme?.status === 'calculating' && (
                <div className="stat-value text-muted animate-fade-in">-</div>
              )}
            </div>
            {schemes.length > 1 && easiestPathScheme && (
              <p className="text-xs text-muted text-center mt-3">Calculated using {easiestPathScheme.schemeName}</p>
            )}
          </div>

          {/* Charts */}
          {chartScheme && (
            <>
              <h3 className="text-sm font-medium text-muted uppercase tracking-wide mt-2 flex items-center">
                Visualizing: {chartScheme.schemeName}
                <Tooltip content="This chart visualizes your progress and the breakdown of weights. It automatically displays the data for the grading method that offers the easiest path to your Target Grade." position="tooltip-left" />
              </h3>
              <InsightsCharts
                components={chartComponents}
                pointsEarned={chartScheme.pointsEarned}
                pointsLost={chartScheme.pointsLost}
                pointsRemaining={chartScheme.pointsRemaining}
              />
            </>
          )}

        </div>
      </div>
    </div>
  );
}
