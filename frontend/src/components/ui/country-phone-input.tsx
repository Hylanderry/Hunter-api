import * as React from 'react';
import { ChevronDown, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

interface Country {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
  mask: string;
  maxLength: number;
}

const countries: Country[] = [
  // América do Sul
  { code: 'BR', name: 'Brasil', dialCode: '+55', flag: '🇧🇷', mask: '(##) #####-####', maxLength: 11 },
  { code: 'AR', name: 'Argentina', dialCode: '+54', flag: '🇦🇷', mask: '## ####-####', maxLength: 10 },
  { code: 'CL', name: 'Chile', dialCode: '+56', flag: '🇨🇱', mask: '# ####-####', maxLength: 9 },
  { code: 'CO', name: 'Colômbia', dialCode: '+57', flag: '🇨🇴', mask: '### ###-####', maxLength: 10 },
  { code: 'PE', name: 'Peru', dialCode: '+51', flag: '🇵🇪', mask: '### ###-###', maxLength: 9 },
  { code: 'UY', name: 'Uruguai', dialCode: '+598', flag: '🇺🇾', mask: '## ###-###', maxLength: 8 },
  { code: 'PY', name: 'Paraguai', dialCode: '+595', flag: '🇵🇾', mask: '### ###-###', maxLength: 9 },
  { code: 'BO', name: 'Bolívia', dialCode: '+591', flag: '🇧🇴', mask: '#### ####', maxLength: 8 },
  { code: 'EC', name: 'Equador', dialCode: '+593', flag: '🇪🇨', mask: '## ###-####', maxLength: 9 },
  { code: 'VE', name: 'Venezuela', dialCode: '+58', flag: '🇻🇪', mask: '### ###-####', maxLength: 10 },
  { code: 'GY', name: 'Guiana', dialCode: '+592', flag: '🇬🇾', mask: '### ####', maxLength: 7 },
  { code: 'SR', name: 'Suriname', dialCode: '+597', flag: '🇸🇷', mask: '### ####', maxLength: 7 },
  
  // América do Norte
  { code: 'US', name: 'Estados Unidos', dialCode: '+1', flag: '🇺🇸', mask: '(###) ###-####', maxLength: 10 },
  { code: 'CA', name: 'Canadá', dialCode: '+1', flag: '🇨🇦', mask: '(###) ###-####', maxLength: 10 },
  { code: 'MX', name: 'México', dialCode: '+52', flag: '🇲🇽', mask: '## ####-####', maxLength: 10 },
  
  // Europa
  { code: 'PT', name: 'Portugal', dialCode: '+351', flag: '🇵🇹', mask: '### ###-###', maxLength: 9 },
  { code: 'ES', name: 'Espanha', dialCode: '+34', flag: '🇪🇸', mask: '### ###-###', maxLength: 9 },
  { code: 'FR', name: 'França', dialCode: '+33', flag: '🇫🇷', mask: '# ## ## ## ##', maxLength: 9 },
  { code: 'DE', name: 'Alemanha', dialCode: '+49', flag: '🇩🇪', mask: '#### #######', maxLength: 11 },
  { code: 'IT', name: 'Itália', dialCode: '+39', flag: '🇮🇹', mask: '### ###-####', maxLength: 10 },
  { code: 'GB', name: 'Reino Unido', dialCode: '+44', flag: '🇬🇧', mask: '#### ######', maxLength: 10 },
  { code: 'IE', name: 'Irlanda', dialCode: '+353', flag: '🇮🇪', mask: '## ###-####', maxLength: 9 },
  { code: 'NL', name: 'Países Baixos', dialCode: '+31', flag: '🇳🇱', mask: '# ########', maxLength: 9 },
  { code: 'BE', name: 'Bélgica', dialCode: '+32', flag: '🇧🇪', mask: '### ## ## ##', maxLength: 9 },
  { code: 'CH', name: 'Suíça', dialCode: '+41', flag: '🇨🇭', mask: '## ### ## ##', maxLength: 9 },
  { code: 'AT', name: 'Áustria', dialCode: '+43', flag: '🇦🇹', mask: '### ######', maxLength: 10 },
  { code: 'SE', name: 'Suécia', dialCode: '+46', flag: '🇸🇪', mask: '## ###-####', maxLength: 9 },
  { code: 'NO', name: 'Noruega', dialCode: '+47', flag: '🇳🇴', mask: '### ## ###', maxLength: 8 },
  { code: 'DK', name: 'Dinamarca', dialCode: '+45', flag: '🇩🇰', mask: '## ## ## ##', maxLength: 8 },
  { code: 'FI', name: 'Finlândia', dialCode: '+358', flag: '🇫🇮', mask: '## ###-####', maxLength: 9 },
  { code: 'PL', name: 'Polônia', dialCode: '+48', flag: '🇵🇱', mask: '### ###-###', maxLength: 9 },
  { code: 'CZ', name: 'República Tcheca', dialCode: '+420', flag: '🇨🇿', mask: '### ### ###', maxLength: 9 },
  { code: 'GR', name: 'Grécia', dialCode: '+30', flag: '🇬🇷', mask: '### ###-####', maxLength: 10 },
  { code: 'RO', name: 'Romênia', dialCode: '+40', flag: '🇷🇴', mask: '### ###-###', maxLength: 9 },
  { code: 'HU', name: 'Hungria', dialCode: '+36', flag: '🇭🇺', mask: '## ###-####', maxLength: 9 },
  { code: 'BG', name: 'Bulgária', dialCode: '+359', flag: '🇧🇬', mask: '## ###-####', maxLength: 9 },
  { code: 'HR', name: 'Croácia', dialCode: '+385', flag: '🇭🇷', mask: '## ###-####', maxLength: 9 },
  { code: 'SK', name: 'Eslováquia', dialCode: '+421', flag: '🇸🇰', mask: '### ### ###', maxLength: 9 },
  { code: 'SI', name: 'Eslovênia', dialCode: '+386', flag: '🇸🇮', mask: '## ###-###', maxLength: 8 },
  { code: 'EE', name: 'Estônia', dialCode: '+372', flag: '🇪🇪', mask: '#### ####', maxLength: 8 },
  { code: 'LV', name: 'Letônia', dialCode: '+371', flag: '🇱🇻', mask: '## ###-###', maxLength: 8 },
  { code: 'LT', name: 'Lituânia', dialCode: '+370', flag: '🇱🇹', mask: '### #####', maxLength: 8 },
  { code: 'LU', name: 'Luxemburgo', dialCode: '+352', flag: '🇱🇺', mask: '### ###-###', maxLength: 9 },
  { code: 'MT', name: 'Malta', dialCode: '+356', flag: '🇲🇹', mask: '#### ####', maxLength: 8 },
  { code: 'CY', name: 'Chipre', dialCode: '+357', flag: '🇨🇾', mask: '## ###-###', maxLength: 8 },
  { code: 'IS', name: 'Islândia', dialCode: '+354', flag: '🇮🇸', mask: '### ####', maxLength: 7 },
  
  // Oceania
  { code: 'AU', name: 'Austrália', dialCode: '+61', flag: '🇦🇺', mask: '### ###-###', maxLength: 9 },
  { code: 'NZ', name: 'Nova Zelândia', dialCode: '+64', flag: '🇳🇿', mask: '## ###-####', maxLength: 9 },
];

// Function to apply mask to phone number
const applyMask = (value: string, mask: string): string => {
  const numbers = value.replace(/\D/g, '');
  let result = '';
  let numberIndex = 0;
  
  for (let i = 0; i < mask.length && numberIndex < numbers.length; i++) {
    if (mask[i] === '#') {
      result += numbers[numberIndex];
      numberIndex++;
    } else {
      result += mask[i];
    }
  }
  
  return result;
};

// Function to get placeholder from mask
const getPlaceholder = (mask: string): string => {
  return mask.replace(/#/g, '9');
};

interface CountryPhoneInputProps {
  value: string;
  onChange: (value: string) => void;
  countryCode: string;
  onCountryChange: (code: string, dialCode: string) => void;
  className?: string;
}

export function CountryPhoneInput({
  value,
  onChange,
  countryCode,
  onCountryChange,
  className,
}: CountryPhoneInputProps) {
  const [open, setOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');

  const selectedCountry = countries.find((c) => c.code === countryCode) || countries[0];

  const filteredCountries = React.useMemo(() => {
    if (!search) return countries;
    const searchLower = search.toLowerCase();
    return countries.filter(
      (country) =>
        country.name.toLowerCase().includes(searchLower) ||
        country.dialCode.includes(search) ||
        country.code.toLowerCase().includes(searchLower)
    );
  }, [search]);

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = e.target.value.replace(/\D/g, '');
    const truncated = rawValue.slice(0, selectedCountry.maxLength);
    const formatted = applyMask(truncated, selectedCountry.mask);
    onChange(formatted);
  };

  const dynamicPlaceholder = getPlaceholder(selectedCountry.mask);

  return (
    <div className={cn('flex gap-2', className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <button
            type="button"
            className="flex items-center gap-2 h-12 px-3 bg-secondary border border-border rounded-lg min-w-[100px] hover:bg-secondary/80 transition-colors"
          >
            <span className="text-lg">{selectedCountry.flag}</span>
            <span className="text-sm text-foreground font-medium">{selectedCountry.dialCode}</span>
            <ChevronDown className="w-4 h-4 text-muted-foreground ml-auto" />
          </button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-0 bg-popover border-border" align="start">
          <div className="p-2 border-b border-border">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Buscar país..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>
          <div className="max-h-[300px] overflow-y-auto">
            {filteredCountries.map((country) => (
              <button
                key={country.code}
                type="button"
                className={cn(
                  'w-full flex items-center gap-3 px-3 py-2.5 hover:bg-accent transition-colors text-left',
                  country.code === countryCode && 'bg-accent'
                )}
                onClick={() => {
                  onCountryChange(country.code, country.dialCode);
                  onChange(''); // Clear phone when country changes
                  setOpen(false);
                  setSearch('');
                }}
              >
                <span className="text-lg">{country.flag}</span>
                <span className="flex-1 text-sm text-foreground">{country.name}</span>
                <span className="text-sm text-muted-foreground">{country.dialCode}</span>
              </button>
            ))}
          </div>
        </PopoverContent>
      </Popover>
      <Input
        type="tel"
        placeholder={dynamicPlaceholder}
        value={value}
        onChange={handlePhoneChange}
        className="h-12 px-4 flex-1"
      />
    </div>
  );
}
