import React, { useState } from 'react';
import { ChevronDown, Check } from 'lucide-react';

interface Props {
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
}

export default function CustomDropdown({ options, value, onChange, placeholder }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const selectedOption = options.find(o => o.value === value);

  return (
    <div className="relative">
      <button 
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-[#111] border border-[#333] text-white p-3 rounded-lg flex justify-between items-center hover:border-gray-500 transition-colors"
      >
        <span className={selectedOption ? 'text-white' : 'text-gray-500'}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={18} className={`text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute z-50 w-full mt-2 bg-[#0a0a0a] border border-[#333] rounded-lg shadow-2xl overflow-hidden max-h-60 overflow-y-auto">
            {options.length === 0 && (
              <div className="p-3 text-gray-500 text-sm text-center">No hay opciones</div>
            )}
            {options.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => { onChange(opt.value); setIsOpen(false); }}
                className="w-full flex items-center justify-between p-3 text-left hover:bg-[#1a1a1a] text-sm text-gray-300 hover:text-white transition-colors"
              >
                {opt.label}
                {value === opt.value && <Check size={16} className="text-brand-blue" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
