import React, { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { ApexOptions } from 'apexcharts';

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

interface RadarChartProps {
  assessmentData: AssessmentData[];
  selectedCategory?: string | null;
  title?: string;
}

export const RadarChart: React.FC<RadarChartProps> = ({ assessmentData, selectedCategory, title }) => {
  const chartData = useMemo(() => {
    // Filter out subtopics (items with parentId) to avoid crowding
    const mainTopics = assessmentData.filter(item => !item.parentId);
    
    const categories = mainTopics.map(item => item.name);
    const levelOfExistence = mainTopics.map(item => item.existence);
    const levelOfExecution = mainTopics.map(item => item.execution);
    
    return {
      categories,
      levelOfExistence,
      levelOfExecution
    };
  }, [assessmentData]);

  type HslTriplet = { h: number; s: number; l: number };

  const parseHslTriplet = (raw: string): HslTriplet | null => {
    // Supports values like: "340 75% 50%" or "340, 75%, 50%".
    const cleaned = raw.replace(/\s+/g, ' ').trim();
    const parts = cleaned.includes(',')
      ? cleaned.split(',').map(p => p.trim())
      : cleaned.split(' ').map(p => p.trim());

    if (parts.length < 3) return null;

    const h = Number(parts[0]);
    const s = Number(parts[1].replace('%', ''));
    const l = Number(parts[2].replace('%', ''));

    if ([h, s, l].some(v => Number.isNaN(v))) return null;

    return { h, s, l };
  };

  const hslToRgb = ({ h, s, l }: HslTriplet) => {
    const sN = s / 100;
    const lN = l / 100;

    const c = (1 - Math.abs(2 * lN - 1)) * sN;
    const hPrime = ((h % 360) + 360) % 360 / 60;
    const x = c * (1 - Math.abs((hPrime % 2) - 1));

    let r1 = 0;
    let g1 = 0;
    let b1 = 0;

    if (hPrime >= 0 && hPrime < 1) [r1, g1, b1] = [c, x, 0];
    else if (hPrime >= 1 && hPrime < 2) [r1, g1, b1] = [x, c, 0];
    else if (hPrime >= 2 && hPrime < 3) [r1, g1, b1] = [0, c, x];
    else if (hPrime >= 3 && hPrime < 4) [r1, g1, b1] = [0, x, c];
    else if (hPrime >= 4 && hPrime < 5) [r1, g1, b1] = [x, 0, c];
    else if (hPrime >= 5 && hPrime < 6) [r1, g1, b1] = [c, 0, x];

    const m = lN - c / 2;
    const r = Math.round((r1 + m) * 255);
    const g = Math.round((g1 + m) * 255);
    const b = Math.round((b1 + m) * 255);

    return { r, g, b };
  };

  const cssVarToRgba = (cssVarName: string, alpha: number) => {
    if (typeof window === 'undefined') return `rgba(0, 0, 0, ${alpha})`;

    const raw = getComputedStyle(document.documentElement)
      .getPropertyValue(cssVarName)
      .trim();

    const triplet = parseHslTriplet(raw);
    if (!triplet) return `rgba(0, 0, 0, ${alpha})`;

    const { r, g, b } = hslToRgb(triplet);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const categoryToCssVarName = (category: string | null | undefined) => {
    const allowed = new Set([
      'objectives',
      'team',
      'analytics-needs',
      'business-cases',
      'data-structure',
      'ai',
      'governance',
    ]);

    if (category && allowed.has(category)) return `--${category}`;
    return '--primary';
  };

  // Get solid color for stroke (no transparency)
  const getCategoryColor = (category: string | null | undefined) => {
    return `hsl(var(${categoryToCssVarName(category)}))`;
  };

  const getCategoryColorRGBA = (category: string | null | undefined, opacity: number = 0.5) => {
    return cssVarToRgba(categoryToCssVarName(category), opacity);
  };

  const options: ApexOptions = {
    chart: {
      height: 550,
      type: 'radar',
      background: 'transparent',
      fontFamily: 'inherit',
      toolbar: {
        show: false
      },
      animations: {
        enabled: false
      }
    },
    tooltip: {
      enabled: true,
      theme: 'dark',
      style: {
        fontSize: '13px',
        fontFamily: 'inherit'
      },
      custom: undefined,
      fillSeriesColor: false,
      marker: {
        show: true
      },
      x: {
        show: true
      },
      y: {
        formatter: (value: number) => value.toString()
      }
    },
    xaxis: {
      categories: chartData.categories,
      labels: {
        show: true,
        style: {
          fontSize: '13px',
          fontWeight: 500,
          colors: 'hsl(var(--muted-foreground))'
        },
        formatter: function(value: string) {
          // Break long labels into multiple lines for better readability
          const words = value.split(' ');
          if (words.length > 2) {
            // For longer labels, break into smaller chunks
            const chunks = [];
            for (let i = 0; i < words.length; i += 2) {
              chunks.push(words.slice(i, i + 2).join(' '));
            }
            return chunks.join('\n');
          }
          return value;
        }
      }
    },
    yaxis: {
      min: 0,
      max: 5,
      tickAmount: 5,
      labels: {
        show: false
      }
    },
    legend: {
      position: 'top',
      horizontalAlign: 'center',
      fontSize: '14px',
      fontWeight: 500,
      offsetY: 0,
      labels: {
        colors: 'hsl(var(--muted-foreground))'
      }
    },
    colors: [getCategoryColor(selectedCategory), 'hsl(var(--execution))'],
    fill: {
      type: 'solid',
      opacity: 1, // Keep at 1, control transparency via RGBA colors
      colors: [
        getCategoryColorRGBA(selectedCategory, 0.5), // Series 0 @ 50% opacity
        cssVarToRgba('--execution', 0.5), // Series 1 @ 50% opacity
      ],
    },
    stroke: {
      width: 2
    },
    markers: {
      size: 4
    },
    grid: {
      show: false
    },
    plotOptions: {
      radar: {
        size: 220,
        offsetX: 0,
        offsetY: 0,
        polygons: {
          strokeColors: 'hsl(var(--border))',
          strokeWidth: '1',
          connectorColors: 'hsl(var(--border))',
          fill: {
            colors: ['transparent']
          }
        }
      }
    },
    responsive: [{
      breakpoint: 1200,
      options: {
        plotOptions: {
          radar: {
            size: 200
          }
        }
      }
    }, {
      breakpoint: 768,
      options: {
        plotOptions: {
          radar: {
            size: 180
          }
        }
      }
    }],
    theme: {
      mode: 'dark'
    }
  };

  const series = [{
    name: 'Level of Existence',
    data: chartData.levelOfExistence
  }, {
    name: 'Level of Execution',
    data: chartData.levelOfExecution
  }];

  return (
    <div className="w-full max-w-6xl mx-auto rounded-lg" style={{ backgroundColor: 'hsl(var(--chart-bg))' }}>
      {title && (
        <div className="mb-4 text-center">
          <h3 className="text-xl font-semibold">{title}</h3>
        </div>
      )}
      <Chart
        options={options}
        series={series}
        type="radar"
        height={550}
        width="100%"
        style={{ padding: 0, width: '100%' }}
      />
    </div>
  );
};