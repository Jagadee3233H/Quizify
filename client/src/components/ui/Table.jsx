import { forwardRef } from 'react';

const Table = forwardRef(({ children, className = '', striped, hover, bordered, compact, ...props }, ref) => (
  <div className={`table-container ${className}`} {...props}>
    <table className={`table ${striped ? 'table-striped' : ''} ${hover ? 'table-hover' : ''} ${bordered ? 'table-bordered' : ''} ${compact ? 'table-compact' : ''}`} role="grid">
      {children}
    </table>
  </div>
));

Table.displayName = 'Table';

const TableHead = forwardRef(({ children, className = '', ...props }, ref) => (
  <thead ref={ref} className={`[&_tr]:border-b [&_tr]:border-gray-200 dark:[&_tr]:border-gray-800 ${className}`} {...props}>
    {children}
  </thead>
));

TableHead.displayName = 'TableHead';

const TableBody = forwardRef(({ children, className = '', emptyMessage, emptyColSpan, ...props }, ref) => (
  <tbody ref={ref} className={className} {...props}>
    {children}
    {emptyMessage && (
      <tr>
        <td colSpan={emptyColSpan || 1} className="px-4 py-12 text-center text-gray-500">
          {emptyMessage}
        </td>
      </tr>
    )}
  </tbody>
));

TableBody.displayName = 'TableBody';

const TableRow = forwardRef(({ children, className = '', clickable, selected, ...props }, ref) => (
  <tr
    ref={ref}
    className={`${clickable ? 'cursor-pointer' : ''} ${selected ? 'bg-primary-50 dark:bg-primary-900/30' : ''} ${className}`}
    {...props}
  >
    {children}
  </tr>
));

TableRow.displayName = 'TableRow';

const TableHeader = forwardRef(({ children, className = '', width, align = 'left', sortable, onSort, ...props }, ref) => (
  <th
    ref={ref}
    style={{ width }}
    className={`px-4 py-3 font-semibold text-gray-600 dark:text-gray-300 bg-gray-50 dark:bg-gray-800/70 border-b border-gray-100 dark:border-gray-800 uppercase tracking-wider text-xs ${align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : ''} ${sortable ? 'cursor-pointer select-none hover:bg-gray-100 dark:hover:bg-gray-800' : ''} ${className}`}
    {...props}
    onClick={sortable ? onSort : undefined}
    aria-sort={sortable ? 'none' : undefined}
  >
    <div className="flex items-center gap-1.5 justify-start">
      {children}
      {sortable && (
        <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16l-4-4 4-4m6 0l4-4-4-4m-6 8l4-4 4-4" />
        </svg>
      )}
    </div>
  </th>
));

TableHeader.displayName = 'TableHeader';

const TableCell = forwardRef(({ children, className = '', align = 'left', ...props }, ref) => (
  <td
    ref={ref}
    className={`px-4 py-3 border-b border-gray-100 dark:border-gray-800 text-gray-900 dark:text-gray-100 ${align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : ''} ${className}`}
    {...props}
  >
    {children}
  </td>
));

TableCell.displayName = 'TableCell';

Table.Header = TableHead;
Table.Body = TableBody;
Table.Row = TableRow;
Table.HeaderCell = TableHeader;
Table.Cell = TableCell;

export default Table;