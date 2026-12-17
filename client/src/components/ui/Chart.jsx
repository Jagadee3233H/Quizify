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
    colors = ['#8F0417', '#E11D3A', '#FFA3AE', '#5B0A14', '#22c55e'],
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
    barSize,
    xAxisTickFormatter,
    className = '',
    ...props
  }, ref) => {
    const containerRef = useRef(null);

    const CustomTooltip = ({ active, payload, label }) => {
      if (active && payload && payload.length) {
        if (payload[0]?.payload?.__empty) return null;
        const heading = label || payload[0]?.name || payload[0]?.payload?.[xKey] || '';
        return (
          <div className="bg-white dark:bg-[#160C0F] rounded-lg shadow-lg border border-gray-100 dark:border-primary-900/50 p-3 min-w-[140px]">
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
      margin: { top: 10, right: 12, left: 0, bottom: 4, ...margin },
    };

    const renderCommonElements = () => (
      <>
        {showGrid && (
          <CartesianGrid strokeDasharray="3 3" stroke="#9ca3af" strokeOpacity={0.25} vertical={false} />
        )}
        <XAxis
          dataKey={xKey}
          stroke="#9ca3af"
          fontSize={11}
          tickLine={false}
          axisLine={{ stroke: '#9ca3af', strokeOpacity: 0.3 }}
          interval={0}
          tickFormatter={xAxisTickFormatter}
          label={xAxisLabel ? { value: xAxisLabel, position: 'insideBottom', offset: -6, fontSize: 11, fill: '#9ca3af' } : undefined}
        />
        <YAxis
          width={34}
          stroke="#9ca3af"
          fontSize={11}
          tickLine={false}
          axisLine={false}
          allowDecimals={false}
          label={yAxisLabel ? { value: yAxisLabel, angle: -90, position: 'insideLeft', offset: 10, fontSize: 11, fill: '#9ca3af' } : undefined}
        />
        {showTooltip && <Tooltip content={<CustomTooltip />} />}
        {showLegend && (
          <Legend
            layout="horizontal"
            position={legendPosition}
            formatter={(value) => <span className="text-gray-700 dark:text-gray-200">{value}</span>}
          />
        )}
      </>
    );

    let chartContent;

    switch (type) {
      case 'line':
        chartContent = (
          <LineChart ref={containerRef} {...commonProps} className={className} width={width} height={height}>
            {renderCommonElements()}
            {yKeys.map((key, index) => (
              <Line
                key={key}
                type={curveType}
                dataKey={key}
                stroke={colors[index % colors.length]}
                strokeWidth={2.5}
                dot={data.length <= 18 ? { r: 3, strokeWidth: 1.5, fill: colors[index % colors.length] } : false}
                activeDot={{ r: 5.5, strokeWidth: 2 }}
                name={key}
              />
            ))}
          </LineChart>
        );
        break;

      case 'area':
        chartContent = (
          <AreaChart ref={containerRef} {...commonProps} className={className} width={width} height={height}>
            {renderCommonElements()}
            <defs>
              {yKeys.map((key, index) => {
                const color = colors[index % colors.length];
                return (
                  <linearGradient key={`grad-${key}`} id={`rubyAreaGrad-${index}`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={color} stopOpacity={0.38} />
                    <stop offset="95%" stopColor={color} stopOpacity={0.03} />
                  </linearGradient>
                );
              })}
            </defs>
            {yKeys.map((key, index) => (
              <Area
                key={key}
                type={curveType}
                dataKey={key}
                stroke={colors[index % colors.length]}
                fill={`url(#rubyAreaGrad-${index})`}
                strokeWidth={2.5}
                dot={data.length <= 18 ? { r: 3, strokeWidth: 1.5, fill: colors[index % colors.length] } : false}
                activeDot={{ r: 5.5, strokeWidth: 2 }}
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
            {renderCommonElements()}
            {yKeys.map((key, index) => (
              <Bar
                key={key}
                dataKey={key}
                fill={colors[index % colors.length]}
                barSize={barSize}
                radius={[4, 4, 0, 0]}
                name={key}
                stackId={stackOffset ? 'stack' : undefined}
              />
            ))}
          </BarChart>
        );
        break;

      case 'pie': {
        const isMedium = height <= 250;
        chartContent = (
          <PieChart ref={containerRef} className={className} width={width} height={height} margin={{ top: 4, right: 8, bottom: 4, left: 8 }}>
            <Pie
              data={data}
              cx="50%"
              cy={isMedium ? '44%' : '43%'}
              innerRadius={isMedium ? 36 : 46}
              outerRadius={isMedium ? 64 : 80}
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
                formatter={(value) => <span className="text-gray-700 dark:text-gray-200">{value}</span>}
                wrapperStyle={{ paddingTop: isMedium ? '4px' : '10px', fontSize: isMedium ? '11px' : '12px', lineHeight: '18px' }}
              />
            )}
          </PieChart>
        );
        break;
      }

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
