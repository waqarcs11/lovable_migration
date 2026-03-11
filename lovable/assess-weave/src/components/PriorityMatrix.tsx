import { useState, useEffect } from 'react';
import Chart from 'react-apexcharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTheme } from 'next-themes';

interface Initiative {
  id: string;
  title: string;
  description: string;
  status: string;
  progress: number;
  businessChallenge: number; // 0-5, 0 = not set
  businessImpact: number; // 0-5, 0 = not set
  dueDate: string;
  team: string;
  cancellationReason?: string;
}

interface PriorityMatrixProps {
  initiatives: Initiative[];
  onInitiativeSelect?: (initiativeIds: string[]) => void;
  highlightedInitiativeIds?: string[];
  id?: string;
}

const PriorityMatrix = ({ initiatives, onInitiativeSelect, highlightedInitiativeIds = [], id }: PriorityMatrixProps) => {
  const [selectedInitiatives, setSelectedInitiatives] = useState<string[]>([]);
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Format data for ApexCharts bubble chart
  const formatData = (initiatives: Initiative[]) => {
    const count: { [key: string]: any } = {};

    // Filter out draft initiatives (where challenge or impact is 0)
    const validInitiatives = initiatives.filter(
      initiative => initiative.businessChallenge > 0 && initiative.businessImpact > 0
    );

    validInitiatives.forEach(initiative => {
      const key = `${initiative.businessChallenge}-${initiative.businessImpact}`;
      const isHighlighted = highlightedInitiativeIds.includes(initiative.id);
      
      if (!count[key]) {
        count[key] = {
          x: initiative.businessChallenge + Math.random() * 0.1 - 0.05,
          y: initiative.businessImpact + Math.random() * 0.1 - 0.05,
          z: 1,
          initiativeIds: [initiative.id],
          titles: [initiative.title],
          isHighlighted: isHighlighted
        };
      } else {
        count[key].z++;
        count[key].initiativeIds.push(initiative.id);
        count[key].titles.push(initiative.title);
        // If any initiative in this bubble is highlighted, highlight the bubble
        count[key].isHighlighted = count[key].isHighlighted || isHighlighted;
      }
    });

    return Object.values(count);
  };

  const formatDataForChart = () => {
    const formattedData = formatData(initiatives);
    
    return [
      {
        name: 'Initiatives',
        data: formattedData.map(item => ({
          ...item,
          fillColor: item.isHighlighted ? 'hsl(174, 77%, 56%)' : '#666666' // Aqua (primary) if highlighted, gray otherwise
        }))
      }
    ];
  };

  const chartOptions = {
    series: formatDataForChart(),
    chart: {
      height: 350,
      width: 350,
      type: 'bubble' as const,
      offsetX: -30, // Shift chart left to create right margin
      offsetY: -20,
      background: 'transparent',
      zoom: {
        enabled: false
      },
      toolbar: {
        show: false
      },
      events: {
        dataPointSelection: function(event: any, chartContext: any, { seriesIndex, dataPointIndex }: any) {
          const selectedData = chartOptions.series[seriesIndex].data[dataPointIndex];
          const initiativeIds = selectedData.initiativeIds;
          
          // Toggle selection - if already selected, deselect
          const isCurrentlySelected = selectedInitiatives.length > 0 && 
            selectedInitiatives.every(id => initiativeIds.includes(id)) &&
            initiativeIds.every(id => selectedInitiatives.includes(id));
          
          if (isCurrentlySelected) {
            setSelectedInitiatives([]);
            onInitiativeSelect?.([]);
          } else {
            setSelectedInitiatives(initiativeIds);
            onInitiativeSelect?.(initiativeIds);
          }
        }
      }
    },
    plotOptions: {
      bubble: {
        minBubbleRadius: 10,
        maxBubbleRadius: 10 // Fixed size for all bubbles
      }
    },
    dataLabels: {
      enabled: true,
      formatter: function(val: number, opts: any) {
        const data = opts.w.config.series[opts.seriesIndex].data[opts.dataPointIndex];
        return data.z; // Show count inside bubble
      },
      style: {
        fontSize: '12px',
        fontWeight: 600,
        colors: ['#ffffff']
      }
    },
    xaxis: {
      type: 'numeric' as const,
      tickAmount: 5,
      min: -0.3,
      max: 5.3,
      tickValues: [0, 1, 2, 3, 4, 5],
      axisBorder: {
        show: false
      },
      title: {
        text: 'Business Challenge',
        style: {
          color: isDark ? '#9ca3af' : '#4b5563',
          fontSize: '12px',
          fontWeight: 400,
          fontFamily: 'inherit'
        }
      },
      labels: {
        formatter: function(val: string) {
          const numVal = parseFloat(val);
          return numVal.toFixed(0);
        },
        style: {
          colors: isDark ? '#9ca3af' : '#6b7280'
        }
      }
    },
    yaxis: {
      min: -0.3,
      max: 5.3,
      tickAmount: 5,
      tickValues: [0, 1, 2, 3, 4, 5],
      title: {
        text: 'Impact',
        offsetX: 10,
        offsetY: 0,
        style: {
          color: isDark ? '#9ca3af' : '#4b5563',
          fontSize: '12px',
          fontWeight: 400,
          fontFamily: 'inherit'
        }
      },
      labels: {
        formatter: function(val: number) {
          return val.toFixed(0);
        },
        style: {
          colors: isDark ? '#9ca3af' : '#6b7280'
        }
      }
    },
    tooltip: {
      theme: isDark ? 'dark' : 'light',
      custom: function({ series, seriesIndex, dataPointIndex, w }: any) {
        const data = w.config.series[seriesIndex].data[dataPointIndex];
        const bgColor = isDark ? '#1f2937' : '#ffffff';
        const textColor = isDark ? '#f9fafb' : '#111827';
        const borderColor = isDark ? '#374151' : '#e5e7eb';
        return (
          `<div style="background: ${bgColor}; border: 1px solid ${borderColor}; border-radius: 8px; padding: 12px; color: ${textColor}; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); z-index: 9999 !important; position: relative;">` +
          '<div style="font-weight: 500; margin-bottom: 4px;">Initiatives</div>' +
          '<div style="font-size: 12px;">Challenge: ' + data.x.toFixed(0) + '</div>' +
          '<div style="font-size: 12px;">Impact: ' + data.y.toFixed(0) + '</div>' +
          '<div style="font-size: 12px;">Count: ' + data.z + '</div>' +
          '<div style="font-size: 11px; margin-top: 8px; max-width: 200px;">' + 
          data.titles.join('<br>') + 
          '</div>' +
          '</div>'
        );
      }
    },
    grid: {
      show: false
    },
    annotations: {
      xaxis: [{
        x: 2.5,
        strokeDashArray: 0,
        borderColor: isDark ? '#6b7280' : '#9ca3af',
        borderWidth: 2
      }],
      yaxis: [{
        y: 2.5,
        strokeDashArray: 0,
        borderColor: isDark ? '#6b7280' : '#9ca3af',
        borderWidth: 2
      }]
    },
    theme: {
      mode: isDark ? 'dark' as const : 'light' as const
    },
    colors: ['#666666'], // Single color - will be overridden by fillColor
    stroke: {
      colors: ['hsl(174, 77%, 56%)'], // Aqua stroke for highlighted bubbles
      width: [2]
    },
    legend: {
      show: false // Remove legend
    }
  };

  return (
    <div id={id} className="flex justify-center items-center min-h-[60vh]">
      <Card className="w-full max-w-5xl mb-6 border-none">
        <CardHeader className="text-center pb-2">
        <CardTitle className="text-xl">Priority Matrix</CardTitle>
        <CardDescription>
          Interactive view of initiatives by business challenge and impact
        </CardDescription>
      </CardHeader>
      <CardContent className="flex justify-center">
        <div className="relative">
          <div className="w-[490px] h-[420px] overflow-visible p-5 bg-transparent relative">
            {/* Background quadrant labels */}
            <div className="absolute left-3 right-3 bottom-8 top-8 pointer-events-none" style={{ transform: 'translate(-8%, -5%)', width: 'calc(100% + 30px)', height: 'calc(100% + 20px)' }}>
              <div className="grid grid-cols-2 grid-rows-2 h-full w-full overflow-hidden rounded-lg">
                {/* Top Left - Priority (Low Challenge, High Impact) */}
                <div className="flex items-center justify-center rounded-tl-lg" style={{ backgroundColor: isDark ? 'rgba(245, 158, 11, 0.12)' : 'rgba(245, 158, 11, 0.08)' }}>
                  <span className="text-xs font-medium opacity-40">Priority</span>
                </div>
                {/* Top Right - Critical (High Challenge, High Impact) */}
                <div className="flex items-center justify-center rounded-tr-lg" style={{ backgroundColor: isDark ? 'rgba(239, 68, 68, 0.12)' : 'rgba(239, 68, 68, 0.08)' }}>
                  <span className="text-xs font-medium opacity-40">Critical</span>
                </div>
                {/* Bottom Left - Backlog (Low Challenge, Low Impact) */}
                <div className="flex items-center justify-center rounded-bl-lg" style={{ backgroundColor: isDark ? 'rgba(107, 114, 128, 0.12)' : 'rgba(107, 114, 128, 0.08)' }}>
                  <span className="text-xs font-medium opacity-40">Backlog</span>
                </div>
                {/* Bottom Right - Opportunistic (High Challenge, Low Impact) */}
                <div className="flex items-center justify-center rounded-br-lg" style={{ backgroundColor: isDark ? 'rgba(59, 130, 246, 0.12)' : 'rgba(59, 130, 246, 0.08)' }}>
                  <span className="text-xs font-medium opacity-40">Opportunistic</span>
                </div>
              </div>
            </div>
            
            {/* Chart overlay */}
            <div className="relative z-10">
              <Chart
                options={chartOptions}
                series={chartOptions.series}
                type="bubble"
                height={450}
                width={450}
                key={highlightedInitiativeIds.join(',')} // Force re-render when highlights change
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
    </div>
  );
};

export default PriorityMatrix;