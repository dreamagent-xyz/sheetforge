import React, { useEffect, useRef } from 'react';
import * as echarts from 'echarts';
import { ChartDefinition, Worksheet } from '../../types/spreadsheet';
import { cellKey, colIndexToLetters } from '../../utils/coordinate';
import { X, Move } from 'lucide-react';

interface ChartsOverlayProps {
  sheet: Worksheet;
  charts: ChartDefinition[];
  onUpdateChart: (chart: ChartDefinition) => void;
  onDeleteChart: (id: string) => void;
}

export const ChartsOverlay: React.FC<ChartsOverlayProps> = ({
  sheet,
  charts,
  onUpdateChart,
  onDeleteChart,
}) => {
  return (
    <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
      {charts.map((chart) => (
        <ChartItem
          key={chart.id}
          sheet={sheet}
          chart={chart}
          onUpdate={onUpdateChart}
          onDelete={() => onDeleteChart(chart.id)}
        />
      ))}
    </div>
  );
};

const ChartItem: React.FC<{
  sheet: Worksheet;
  chart: ChartDefinition;
  onUpdate: (c: ChartDefinition) => void;
  onDelete: () => void;
}> = ({ sheet, chart, onUpdate, onDelete }) => {
  const chartRef = useRef<HTMLDivElement | null>(null);
  const echartsInstance = useRef<echarts.ECharts | null>(null);

  // Extract series and labels from sheet dataRange
  useEffect(() => {
    if (!chartRef.current) return;

    if (!echartsInstance.current) {
      echartsInstance.current = echarts.init(chartRef.current);
    }

    const { startRow, startCol, endRow, endCol } = chart.dataRange;
    const categories: string[] = [];
    const seriesData: { name: string; data: number[] }[] = [];

    // Header row
    for (let c = startCol + 1; c <= endCol; c++) {
      const headerCell = sheet.cells[cellKey(startRow, c)];
      seriesData.push({
        name: headerCell?.displayValue || colIndexToLetters(c),
        data: [],
      });
    }

    // Rows
    for (let r = startRow + 1; r <= endRow; r++) {
      const labelCell = sheet.cells[cellKey(r, startCol)];
      categories.push(labelCell?.displayValue || String(r + 1));

      for (let c = startCol + 1; c <= endCol; c++) {
        const cell = sheet.cells[cellKey(r, c)];
        const val = typeof cell?.value === 'number' ? cell.value : parseFloat(String(cell?.value || '0')) || 0;
        const seriesIdx = c - (startCol + 1);
        if (seriesData[seriesIdx]) {
          seriesData[seriesIdx].data.push(val);
        }
      }
    }

    let option: echarts.EChartsOption = {};

    switch (chart.type) {
      case 'column':
      case 'bar':
        option = {
          title: { text: chart.title, left: 'center', textStyle: { fontSize: 13 } },
          tooltip: { trigger: 'axis' },
          legend: chart.hasLegend ? { bottom: 0 } : undefined,
          xAxis: { type: 'category', data: categories },
          yAxis: { type: 'value' },
          series: seriesData.map((s) => ({
            name: s.name,
            type: chart.type === 'column' ? 'bar' : 'bar',
            data: s.data,
            itemStyle: { borderRadius: [3, 3, 0, 0] },
          })),
        };
        break;

      case 'line':
      case 'area':
        option = {
          title: { text: chart.title, left: 'center', textStyle: { fontSize: 13 } },
          tooltip: { trigger: 'axis' },
          legend: chart.hasLegend ? { bottom: 0 } : undefined,
          xAxis: { type: 'category', data: categories },
          yAxis: { type: 'value' },
          series: seriesData.map((s) => ({
            name: s.name,
            type: 'line',
            smooth: true,
            areaStyle: chart.type === 'area' ? { opacity: 0.3 } : undefined,
            data: s.data,
          })),
        };
        break;

      case 'pie':
      case 'doughnut': {
        const pieData = categories.map((cat, i) => ({
          name: cat,
          value: seriesData[0]?.data[i] || 0,
        }));
        option = {
          title: { text: chart.title, left: 'center', textStyle: { fontSize: 13 } },
          tooltip: { trigger: 'item' },
          legend: chart.hasLegend ? { bottom: 0 } : undefined,
          series: [
            {
              type: 'pie',
              radius: chart.type === 'doughnut' ? ['40%', '70%'] : '65%',
              data: pieData,
            },
          ],
        };
        break;
      }

      case 'scatter':
      case 'bubble': {
        const scatterData = categories.map((_, i) => [
          seriesData[0]?.data[i] || 0,
          seriesData[1]?.data[i] || 0,
        ]);
        option = {
          title: { text: chart.title, left: 'center', textStyle: { fontSize: 13 } },
          xAxis: { type: 'value' },
          yAxis: { type: 'value' },
          series: [{ type: 'scatter', data: scatterData, symbolSize: chart.type === 'bubble' ? 20 : 10 }],
        };
        break;
      }

      case 'radar': {
        const maxVal = Math.max(...seriesData.flatMap((s) => s.data), 100);
        option = {
          title: { text: chart.title, left: 'center', textStyle: { fontSize: 13 } },
          radar: {
            indicator: categories.map((c) => ({ name: c, max: maxVal * 1.1 })),
          },
          series: [
            {
              type: 'radar',
              data: seriesData.map((s) => ({ name: s.name, value: s.data })),
            },
          ],
        };
        break;
      }
    }

    echartsInstance.current.setOption(option, true);
    echartsInstance.current.resize();
  }, [sheet, chart]);

  // Dragging chart position
  const handleDragStart = (e: React.MouseEvent) => {
    e.stopPropagation();
    const startX = e.clientX - chart.x;
    const startY = e.clientY - chart.y;

    const onMouseMove = (moveEvt: MouseEvent) => {
      onUpdate({
        ...chart,
        x: Math.max(50, moveEvt.clientX - startX),
        y: Math.max(30, moveEvt.clientY - startY),
      });
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: `${chart.x}px`,
        top: `${chart.y}px`,
        width: `${chart.width}px`,
        height: `${chart.height}px`,
        backgroundColor: 'var(--bg-surface)',
        border: '1px solid var(--border-default)',
        borderRadius: '6px',
        boxShadow: 'var(--shadow-card)',
        pointerEvents: 'auto',
        zIndex: 35,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* Chart Title / Drag Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '4px 8px',
          borderBottom: '1px solid var(--border-subtle)',
          cursor: 'grab',
          backgroundColor: 'var(--bg-header)',
          borderTopLeftRadius: '6px',
          borderTopRightRadius: '6px',
        }}
        onMouseDown={handleDragStart}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '11px', fontWeight: 600 }}>
          <Move size={12} />
          <span>{chart.title}</span>
        </div>
        <button
          onClick={onDelete}
          style={{ width: '18px', height: '18px', borderRadius: '3px', color: 'var(--text-muted)' }}
          title="Delete Chart"
        >
          <X size={13} />
        </button>
      </div>

      {/* Chart Canvas */}
      <div ref={chartRef} style={{ flex: 1, width: '100%', minHeight: '180px' }} />
    </div>
  );
};
