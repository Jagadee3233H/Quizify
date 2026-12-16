import { forwardRef, useEffect, useRef } from 'react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  RadialBarChart,
  RadialBar,
} from 'recharts';

const Chart = forwardRef(
  ({
    type = 'line',
    data = [],
    width = '100%',
    height = 300,
    margin = { top: 10, right: 10, left: 0, bottom: 0 },
    colors = ['#6366f1', '#a855f7', '#22c55e', '#f59e0b', '#ef4444'],
    xKey,
    yKeys,
    xAxisLabel,
    yAxisLabel,
    showGrid = true,
    showTooltip = true,
    showLegend = false,
    legendPosition = 'bottom',
    tooltipFormatter,
    curveType = 'natural',
    stackOffset,
    className = '',
    ...props
  }, ref) => {
    const containerRef = useRef(null);

    const CustomTooltip = ({ active, payload, label }) => {
      if (active && payload && payload.length) {
        const heading = label || payload[0]?.name || payload[0]?.payload?.[xKey] || '';
        return (
          <div className="bg-white dark:bg-gray-900 rounded-lg shadow-lg border border-gray-100 dark:border-gray-800 p-3 min-w-[150px]">
            {heading && <p className="font-medium text-gray-900 dark:text-gray-100 mb-2">{heading}</p>}
            {payload.map((entry, index) => (
              <p key={index} className="text-sm flex items-center gap-2" style={{ color: entry.color || entry.payload?.fill }}>
                <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.payload?.fill }} />
                {entry.name}: {tooltipFormatter ? tooltipFormatter(entry.value, entry.name) : entry.value}
              </p>
            ))}
          </div>
        );
      }
      return null;
    };

    const renderPieSliceLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
      if (!percent || percent < 0.06) return null;
      const RADIAN = Math.PI / 180;
      const radius = innerRadius + (outerRadius - innerRadius) * 0.55;
      const x = cx + radius * Math.cos(-midAngle * RADIAN);
      const y = cy + radius * Math.sin(-midAngle * RADIAN);
      return (
        <text
          x={x}
          y={y}
          fill="#ffffff"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={11}
          fontWeight={600}
        >
          {`${Math.round(percent * 100)}%`}
        </text>
      );
    };

    const commonProps = {
      data,
      margin,
      children: [
        showGrid && <CartesianGrid key="grid" strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />,
        <XAxis
          key="x-axis"
          dataKey={xKey}
          stroke="#9ca3af"
          fontSize={12}
          tickLine={false}
          axisLine={{ stroke: '#e5e7eb' }}
          label={{ value: xAxisLabel, position: 'insideBottom', offset: -10, fontSize: 11, fill: '#9ca3af' }}
        />,
        <YAxis
          key="y-axis"
          stroke="#9ca3af"
          fontSize={12}
          tickLine={false}
          axisLine={false}
          label={{ value: yAxisLabel, angle: -90, position: 'insideLeft', offset: 10, fontSize: 11, fill: '#9ca3af' }}
        />,
        showTooltip && <Tooltip key="tooltip" content={<CustomTooltip />} />,
        showLegend && <Legend key="legend" layout="horizontal" position={legendPosition} />,
      ].filter(Boolean),
    };

    let chartContent;

    switch (type) {
      case 'line':
        chartContent = (
          <LineChart ref={containerRef} {...commonProps} className={className} width={width} height={height}>
            {yKeys.map((key, index) => (
              <Line
                key={key}
                type={curveType}
                dataKey={key}
                stroke={colors[index % colors.length]}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 6, strokeWidth: 2 }}
                name={key}
              />
            ))}
          </LineChart>
        );
        break;

      case 'area':
        chartContent = (
          <AreaChart ref={containerRef} {...commonProps} className={className} width={width} height={height}>
            {yKeys.map((key, index) => (
              <Area
                key={key}
                type={curveType}
                dataKey={key}
                stroke={colors[index % colors.length]}
                fill={colors[index % colors.length]}
                fillOpacity={0.15}
                strokeWidth={2}
                name={key}
                stackId={stackOffset ? 'stack' : undefined}
              />
            ))}
          </AreaChart>
        );
        break;

      case 'bar':
        chartContent = (
          <BarChart ref={containerRef} {...commonProps} className={className} width={width} height={height}>
            {yKeys.map((key, index) => (
              <Bar
                key={key}
                dataKey={key}
                fill={colors[index % colors.length]}
                radius={[4, 4, 0, 0]}
                name={key}
                stackId={stackOffset ? 'stack' : undefined}
              />
            ))}
          </BarChart>
        );
        break;

      case 'pie':
        chartContent = (
          <PieChart ref={containerRef} className={className} width={width} height={height} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <Pie
              data={data}
              cx="50%"
              cy="43%"
              innerRadius={46}
              outerRadius={80}
              paddingAngle={2}
              dataKey={yKeys[0]}
              nameKey={xKey}
              label={renderPieSliceLabel}
              labelLine={false}
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </Pie>
            {showTooltip && <Tooltip content={<CustomTooltip />} />}
            {showLegend && (
              <Legend
                layout="horizontal"
                verticalAlign="bottom"
                align="center"
                iconType="square"
                wrapperStyle={{ paddingTop: '10px', fontSize: '12px', lineHeight: '18px' }}
              />
            )}
          </PieChart>
        );
        break;

      case 'radial':
        chartContent = (
          <RadialBarChart ref={containerRef} className={className} width={width} height={height}>
            <RadialBar
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              startAngle={-90}
              endAngle={270}
              dataKey={yKeys[0]}
              background={{ fill: '#e5e7eb' }}
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
              ))}
            </RadialBar>
          </RadialBarChart>
        );
        break;

      default:
        chartContent = null;
    }

    return (
      <div ref={ref} className={className} {...props}>
        <ResponsiveContainer width={width} height={height}>
          {chartContent}
        </ResponsiveContainer>
      </div>
    );
  }
);

Chart.displayName = 'Chart';

export default Chart;
