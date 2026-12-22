import React, { useCallback } from 'react';
import { SpecialText } from '../ui/special-text';
import { useGlobalKeys } from './keyboard';

const ACTIONS = [
  { key: 'r', file: 'README.md', label: 'README.md', desc: 'Home' },
  { key: 'a', file: 'about.md', label: 'about.md', desc: 'About Me' },
  { key: 'e', file: 'experience.md', label: 'experience.md', desc: 'Experience' },
  { key: 's', file: 'skills.tsx', label: 'skills.tsx', desc: 'Skills & Tech' },
  { key: 'p', file: 'projects.tsx', label: 'projects.tsx', desc: 'Projects' },
  { key: 'c', file: 'contact.sh', label: 'contact.sh', desc: 'Contact' },
];

const Dashboard = ({ onSelectFile, keyboardEnabled = true }) => {
  let d = 0;
  const next = (step = 0.05) => { d += step; return d; };

  const handleAction = useCallback((file) => {
    onSelectFile(file);
  }, [onSelectFile]);

  const handleKeyDown = useCallback((e) => {
    // Ctrl+P belongs to Telescope, and Cmd+A / Cmd+C are select-all and copy.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const action = ACTIONS.find((a) => a.key === e.key.toLowerCase());
    if (action) {
      e.preventDefault();
      handleAction(action.file);
    }
  }, [handleAction]);

  useGlobalKeys(handleKeyDown, keyboardEnabled);

  return (
    <div className="dashboard-overlay">
      <div className="dashboard-content">
        <div className="dashboard-actions">
          {ACTIONS.map((action) => (
            <button
              key={action.key}
              className="dashboard-action"
              onClick={() => handleAction(action.file)}
            >
              <SpecialText speed={5} delay={next(0.06)} className="dashboard-action-key">{`[${action.key}]`}</SpecialText>
              <SpecialText speed={8} delay={next(0.01)} className="dashboard-action-file">{action.label}</SpecialText>
              <SpecialText speed={5} delay={next(0.005)} className="dashboard-action-sep">—</SpecialText>
              <SpecialText speed={8} delay={next(0.005)} className="dashboard-action-desc">{action.desc}</SpecialText>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
