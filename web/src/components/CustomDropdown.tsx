import React, { useState } from 'react';
import { ChevronDownIcon, CheckIcon } from '@heroicons/react/24/outline';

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
        <ChevronDownIcon className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <>
          {/* Overlay para cerrar al hacer clic fuera */}
          <div className="fixed inset-0 z-[9998]" onClick={() => setIsOpen(false)} />
          
          {/* Menú desplegable con z-index muy alto */}
          <div className="absolute z-[9999] w-full mt-2 bg-[#0a0a0a] border border-[#333] rounded-lg shadow-2xl max-h-60 overflow-y-auto">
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
                {value === opt.value && <CheckIcon className="w-4 h-4 text-white" />}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
