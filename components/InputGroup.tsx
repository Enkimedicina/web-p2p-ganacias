import React from 'react';
import { AlertCircle } from 'lucide-react';

interface InputGroupProps {
  label: string;
  value: number | string;
  onChange: (val: string) => void;
  prefix?: string;
  suffix?: string;
  placeholder?: string;
  id: string;
  error?: string;
}

export const InputGroup: React.FC<InputGroupProps> = ({
  label,
  value,
  onChange,
  prefix = "$",
  suffix,
  placeholder,
  id,
  error
}) => {
  return (
    <div className="flex flex-col space-y-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-400">
        {label}
      </label>
      <div className="relative rounded-md shadow-sm">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3">
          <span className="text-gray-500 sm:text-sm">{prefix}</span>
        </div>
        <input
          type="number"
          name={id}
          id={id}
          className={`block w-full rounded-lg border-0 bg-gray-800 py-3 pl-8 pr-12 text-white placeholder:text-gray-500 focus:ring-2 sm:text-sm sm:leading-6 transition-all duration-200 ${
            error 
              ? 'ring-1 ring-red-500 focus:ring-red-500 text-red-50' 
              : 'focus:ring-indigo-500'
          }`}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          step="0.01"
        />
        {suffix && (
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3">
            <span className="text-gray-500 sm:text-sm">{suffix}</span>
          </div>
        )}
      </div>
      {error && (
        <div className="flex items-center mt-1 text-red-400 animate-fade-in">
          <AlertCircle size={14} className="mr-1.5" />
          <span className="text-xs font-medium">{error}</span>
        </div>
      )}
    </div>
  );
};