import { LuSearch } from 'react-icons/lu';

const SearchInput = ({ value, onChange, placeholder = 'Tìm kiếm...', className = '' }) => (
  <div className={`relative ${className}`}>
    <LuSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
    <input
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm focus:border-primary-600 focus:outline-none focus:ring-2 focus:ring-primary-100"
    />
  </div>
);

export default SearchInput;
