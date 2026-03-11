import React, { useMemo, useCallback } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  Position,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface AssessmentData {
  id: string;
  name: string;
  category: 'objectives' | 'team' | 'analytics-needs' | 'business-cases' | 'data-structure' | 'ai' | 'governance';
  existence: number;
  execution: number;
  completed: boolean;
  parentId?: string;
  isParent?: boolean;
}

interface AssessmentFlowDiagramProps {
  assessmentData: AssessmentData[];
  updateAssessmentScore: (id: string, field: 'existence' | 'execution', value: number) => void;
  onItemClick?: (itemId: string) => void;
}

// Custom Node Component
const AssessmentNode = ({ data }: { data: any }) => {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'objectives': return 'hsl(var(--objectives))';
      case 'team': return 'hsl(var(--team))';
      case 'analytics-needs': return 'hsl(var(--analytics-needs))';
      case 'business-cases': return 'hsl(var(--business-cases))';
      case 'data-structure': return 'hsl(var(--data-structure))';
      case 'ai': return 'hsl(var(--ai))';
      case 'governance': return 'hsl(var(--governance))';
      default: return 'hsl(var(--primary))';
    }
  };

  const getCompletionPercentage = () => {
    const total = data.existence + data.execution;
    return (total / 10) * 100;
  };

  return (
    <div className="assessment-node">
      <div 
        className="p-4 bg-background border-2 rounded-lg min-w-[200px] shadow-lg"
        style={{ 
          borderColor: getCategoryColor(data.category),
          backgroundColor: `${getCategoryColor(data.category)}08`
        }}
      >
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h4 className="font-medium text-sm truncate pr-2">{data.name}</h4>
            {data.isParent && (
              <Badge variant="secondary" className="text-xs">Parent</Badge>
            )}
          </div>
          
          <div className="text-xs text-muted-foreground">
            ID: {data.id} | {data.category.charAt(0).toUpperCase() + data.category.slice(1)}
          </div>
          
          <div className="space-y-1">
            <div className="flex justify-between text-xs">
              <span>E: {data.existence}/5</span>
              <span>X: {data.execution}/5</span>
            </div>
            <div className="w-full bg-muted rounded-full h-2">
              <div 
                className="h-2 rounded-full transition-all duration-300"
                style={{ 
                  width: `${getCompletionPercentage()}%`,
                  backgroundColor: getCategoryColor(data.category)
                }}
              />
            </div>
          </div>
          
          <Button
            variant="outline"
            size="sm"
            className="w-full text-xs"
            onClick={() => data.onItemClick?.(data.id)}
          >
            Edit Details
          </Button>
        </div>
      </div>
    </div>
  );
};

const nodeTypes = {
  assessment: AssessmentNode,
};

export const AssessmentFlowDiagram: React.FC<AssessmentFlowDiagramProps> = ({
  assessmentData,
  updateAssessmentScore,
  onItemClick,
}) => {
  const { nodes: initialNodes, edges: initialEdges } = useMemo(() => {
    const nodes: Node[] = [];
    const edges: Edge[] = [];
    
    // Group items by category for better layout
    const categoryGroups: Record<string, AssessmentData[]> = {};
    assessmentData.forEach(item => {
      if (!categoryGroups[item.category]) {
        categoryGroups[item.category] = [];
      }
      categoryGroups[item.category].push(item);
    });

    let yOffset = 0;
    const categorySpacing = 300;
    const nodeSpacing = 180;

    Object.entries(categoryGroups).forEach(([category, items]) => {
      let xOffset = 0;
      
      items.forEach((item, index) => {
        // Position parent nodes on the left, children indented to the right
        const isChild = !!item.parentId;
        const x = isChild ? 220 : 0;
        const y = yOffset + (index * nodeSpacing);

        nodes.push({
          id: item.id,
          type: 'assessment',
          position: { x, y },
          data: {
            ...item,
            onItemClick,
          },
        });

        // Create edges for parent-child relationships
        if (item.parentId) {
          edges.push({
            id: `edge-${item.parentId}-${item.id}`,
            source: item.parentId,
            target: item.id,
            type: 'smoothstep',
            style: { 
              stroke: 'hsl(var(--muted-foreground))', 
              strokeWidth: 2,
              strokeDasharray: '5,5'
            },
            markerEnd: {
              type: 'arrowclosed' as any,
              color: 'hsl(var(--muted-foreground))',
            },
          });
        }
      });
      
      yOffset += items.length * nodeSpacing + categorySpacing;
    });

    return { nodes, edges };
  }, [assessmentData, onItemClick]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const onConnect = useCallback(
    (params: Connection) => setEdges((eds) => addEdge(params, eds)),
    [setEdges]
  );

  return (
    <div className="h-[600px] w-full border rounded-lg overflow-hidden">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="top-right"
        className="bg-background"
      >
        <Background />
        <Controls />
        <MiniMap 
          zoomable 
          pannable 
          className="!bg-background !border"
        />
      </ReactFlow>
    </div>
  );
};