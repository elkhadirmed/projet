import React, { createContext, useContext, useState, useEffect } from 'react';

const StageContext = createContext();

export const useStages = () => {
  const context = useContext(StageContext);
  if (!context) {
    throw new Error('useStages must be used within a StageProvider');
  }
  return context;
};

export const StageProvider = ({ children }) => {
  const [stages, setStages] = useState({
    officier: [],
    officier_rang: [],
    eodr: [],
  });
  const [studentCounts, setStudentCounts] = useState({
    officier: {},
    officier_rang: {},
    eodr: {},
  });
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('theme');
    return saved || 'light';
  });

  // Load data from localStorage on initialization
  useEffect(() => {
    const savedStages = localStorage.getItem('stages');
    const savedCounts = localStorage.getItem('studentCounts');
    
    if (savedStages) {
      try {
        setStages(JSON.parse(savedStages));
      } catch (e) {
        console.error('Error loading stages:', e);
      }
    }
    
    if (savedCounts) {
      try {
        setStudentCounts(JSON.parse(savedCounts));
      } catch (e) {
        console.error('Error loading student counts:', e);
      }
    }
  }, []);

  // Save data to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('stages', JSON.stringify(stages));
  }, [stages]);

  useEffect(() => {
    localStorage.setItem('studentCounts', JSON.stringify(studentCounts));
  }, [studentCounts]);

  const addStage = (category, stageName) => {
    setStages(prev => ({
      ...prev,
      [category]: [...prev[category], stageName]
    }));
    
    setStudentCounts(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [stageName]: 0
      }
    }));
  };

  const removeStage = (category, stageName) => {
    setStages(prev => ({
      ...prev,
      [category]: prev[category].filter(stage => stage !== stageName)
    }));
    
    setStudentCounts(prev => {
      const newCounts = { ...prev[category] };
      delete newCounts[stageName];
      return {
        ...prev,
        [category]: newCounts
      };
    });
  };

  const removeAllStages = (category) => {
    setStages(prev => ({
      ...prev,
      [category]: []
    }));
    
    setStudentCounts(prev => ({
      ...prev,
      [category]: {}
    }));
  };

  const updateStudentCount = (category, stageName, count) => {
    const numericCount = parseInt(count, 10);
    const newCount = isNaN(numericCount) ? 0 : numericCount;
    
    setStudentCounts(prev => ({
      ...prev,
      [category]: {
        ...prev[category],
        [stageName]: newCount
      }
    }));
    
    // Only auto-delete stage if count becomes 0 AND the stage exists
    // This prevents immediate deletion of newly created stages
    if (newCount <= 0 && stages[category]?.includes(stageName)) {
      removeStage(category, stageName);
    }
  };

  const getTotalStudents = (category) => {
    return Object.values(studentCounts[category] || {}).reduce((sum, count) => sum + count, 0);
  };

  const getStageCount = (category) => {
    return stages[category]?.length || 0;
  };

  const toggleTheme = () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const value = {
    stages,
    studentCounts,
    theme,
    addStage,
    removeStage,
    removeAllStages,
    updateStudentCount,
    getTotalStudents,
    getStageCount,
    toggleTheme,
  };

  return (
    <StageContext.Provider value={value}>
      {children}
    </StageContext.Provider>
  );
};