import { AssessmentDashboard } from '@/components/AssessmentDashboard';
import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

const Assessment = () => {
  const [searchParams] = useSearchParams();
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [fromDashboard, setFromDashboard] = useState(false);

  useEffect(() => {
    const moduleId = searchParams.get('module');
    const category = searchParams.get('category');
    const fromDash = searchParams.get('fromDashboard') === 'true';
    
    if (moduleId) {
      setSelectedItemId(moduleId);
    }
    if (category) {
      setSelectedCategory(category);
    }
    setFromDashboard(fromDash);
  }, [searchParams]);

  return (
    <div className="p-6">
      <AssessmentDashboard 
        selectedItemId={selectedItemId} 
        selectedCategory={selectedCategory}
        fromDashboard={fromDashboard}
      />
    </div>
  );
};

export default Assessment;